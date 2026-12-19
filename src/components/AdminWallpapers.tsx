import React, { useState, useMemo, useRef } from 'react';
import {
  Check,
  ExternalLink,
  Images,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import IPhoneMockup from './IPhoneMockup';
import { FIRESTORE_UPGRADE_URL } from '../firebase';
import {
  CATEGORY_MAP,
  classifyWallpaperUploadError,
  deleteWallpaper,
  formatBytes,
  generateDefaultWallpaperTitle,
  PreparedWallpaperUpload,
  prepareWallpaperUpload,
  restoreStarterWallpapers,
  saveWallpaper,
  STARTER_WALLPAPERS,
  Wallpaper,
  WALLPAPER_CATEGORIES,
  WallpaperCategory,
} from '../wallpapers';

interface AdminWallpapersProps {
  wallpapers: Wallpaper[];
  onNotify?: (text: string, type?: 'success' | 'error') => void;
}

type AdminFilter = 'all' | WallpaperCategory;

interface QueuedWallpaperItem {
  tempId: string;
  fileName: string;
  prepared: PreparedWallpaperUpload;
  category: WallpaperCategory;
  featured: boolean;
}

export default function AdminWallpapers({ wallpapers, onNotify }: AdminWallpapersProps) {
  const [filterCategory, setFilterCategory] = useState<AdminFilter>('all');

  // Shared default category & featured flag for bulk uploads (and single edit)
  const [category, setCategory] = useState<WallpaperCategory>('dynamic-island');
  const [featured, setFeatured] = useState(true);

  // Bulk upload queue state
  const [queuedItems, setQueuedItems] = useState<QueuedWallpaperItem[]>([]);
  const [selectedQueueId, setSelectedQueueId] = useState<string | null>(null);
  const [processingProgress, setProcessingProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  // Single-item edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editPreparedUpload, setEditPreparedUpload] = useState<PreparedWallpaperUpload | null>(null);

  const [previewWithClock, setPreviewWithClock] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [quotaErrorHit, setQuotaErrorHit] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Wallpaper | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelUploadRef = useRef(false);

  const editingWallpaper = useMemo(
    () => (editingId ? wallpapers.find((w) => w.id === editingId) || null : null),
    [editingId, wallpapers]
  );

  const filteredWallpapers = useMemo(() => {
    if (filterCategory === 'all') return wallpapers;
    return wallpapers.filter((w) => w.category === filterCategory);
  }, [wallpapers, filterCategory]);

  const counts = useMemo(() => {
    const map: Record<AdminFilter, number> = {
      all: wallpapers.length,
      'dynamic-island': 0,
      notch: 0,
      universal: 0,
    };
    for (const w of wallpapers) {
      if (w.category in map) map[w.category] += 1;
    }
    return map;
  }, [wallpapers]);

  const hasHiddenStarters = useMemo(() => {
    const existingIds = new Set(wallpapers.map((w) => w.id));
    return STARTER_WALLPAPERS.some((s) => !existingIds.has(s.id));
  }, [wallpapers]);

  const activeQueueItem = useMemo(() => {
    if (queuedItems.length === 0) return null;
    if (selectedQueueId) {
      const found = queuedItems.find((item) => item.tempId === selectedQueueId);
      if (found) return found;
    }
    return queuedItems[0];
  }, [queuedItems, selectedQueueId]);

  const isProcessing = processingProgress !== null;
  const isSaving = uploadProgress !== null;

  const resetForm = () => {
    cancelUploadRef.current = false;
    setEditingId(null);
    setEditImageUrl('');
    setEditPreparedUpload(null);
    setQueuedItems([]);
    setSelectedQueueId(null);
    setFormError(null);
    setQuotaErrorHit(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startEdit = (wallpaper: Wallpaper) => {
    setEditingId(wallpaper.id);
    setCategory(wallpaper.category);
    setFeatured(Boolean(wallpaper.featured));
    setEditImageUrl(wallpaper.imageUrl);
    setEditPreparedUpload(null);
    setQueuedItems([]);
    setSelectedQueueId(null);
    setFormError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryChange = (nextCategory: WallpaperCategory) => {
    setCategory(nextCategory);
    if (!editingId && queuedItems.length > 0) {
      setQueuedItems((prev) => prev.map((item) => ({ ...item, category: nextCategory })));
    }
  };

  const handleFeaturedChange = (nextFeatured: boolean) => {
    setFeatured(nextFeatured);
    if (!editingId && queuedItems.length > 0) {
      setQueuedItems((prev) => prev.map((item) => ({ ...item, featured: nextFeatured })));
    }
  };

  const handleFilesSelection = async (fileList: FileList | File[] | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const validImages = files.filter((f) => f.type.startsWith('image/'));

    if (validImages.length === 0) {
      setFormError('Selecciona al menos una imagen válida (PNG, JPG o WebP).');
      return;
    }

    setFormError(null);

    // Single-item Edit mode: replace only that wallpaper's image
    if (editingId) {
      const targetFile = validImages[0];
      setProcessingProgress({ done: 0, total: 1 });
      try {
        const prepared = await prepareWallpaperUpload(targetFile);
        setEditPreparedUpload(prepared);
        setEditImageUrl(prepared.previewDataUrl);
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : 'No se pudo procesar la imagen seleccionada.'
        );
      } finally {
        setProcessingProgress(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
      return;
    }

    // Bulk Create mode: prepare every selected image in full original quality
    const skippedCount = files.length - validImages.length;
    setProcessingProgress({ done: 0, total: validImages.length });

    const newlyPrepared: QueuedWallpaperItem[] = [];
    const failedNames: string[] = [];

    for (let i = 0; i < validImages.length; i++) {
      const file = validImages[i];
      try {
        const prepared = await prepareWallpaperUpload(file);
        newlyPrepared.push({
          tempId: `q_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          prepared,
          category,
          featured,
        });
      } catch {
        failedNames.push(file.name);
      }
      setProcessingProgress({ done: i + 1, total: validImages.length });
    }

    setProcessingProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (newlyPrepared.length > 0) {
      setQueuedItems((prev) => [...prev, ...newlyPrepared]);
      setSelectedQueueId((prev) => prev || newlyPrepared[0].tempId);
    }

    if (failedNames.length > 0 || skippedCount > 0) {
      const issues: string[] = [];
      if (failedNames.length > 0) {
        issues.push(`No se pudieron leer ${failedNames.length} imagen(es)`);
      }
      if (skippedCount > 0) {
        issues.push(`Se omitieron ${skippedCount} archivo(s) que no eran imágenes`);
      }
      setFormError(`${issues.join('. ')}.`);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFilesSelection(e.dataTransfer.files);
  };

  const removeQueueItem = (tempId: string) => {
    setQueuedItems((prev) => {
      const next = prev.filter((item) => item.tempId !== tempId);
      if (selectedQueueId === tempId) {
        setSelectedQueueId(next[0]?.tempId || null);
      }
      return next;
    });
  };

  const updateQueueItemCategory = (tempId: string, nextCat: WallpaperCategory) => {
    setQueuedItems((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, category: nextCat } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setQuotaErrorHit(false);
    cancelUploadRef.current = false;

    // 1. Editing existing wallpaper
    if (editingId) {
      if (!editImageUrl) {
        setFormError('Selecciona una imagen antes de guardar los cambios.');
        return;
      }

      setUploadProgress({ done: 0, total: 1 });
      try {
        const existing = wallpapers.find((w) => w.id === editingId);
        const defaultTitle =
          existing?.title || generateDefaultWallpaperTitle(category, wallpapers.length + 1);

        await saveWallpaper({
          id: editingId,
          title: defaultTitle,
          category,
          imageUrl: editImageUrl,
          originalDataUrl: editPreparedUpload?.originalDataUrl,
          hdWidth: editPreparedUpload?.width ?? existing?.hdWidth,
          hdHeight: editPreparedUpload?.height ?? existing?.hdHeight,
          hdFileSize: editPreparedUpload?.fileSize ?? existing?.hdFileSize,
          hdMimeType: editPreparedUpload?.mimeType ?? existing?.hdMimeType,
          existingHdChunkCount: existing?.hdChunkCount,
          subtitle: existing?.subtitle || '',
          featured,
          createdAt: existing?.createdAt || Date.now(),
        });

        setUploadProgress({ done: 1, total: 1 });
        onNotify?.('Fondo actualizado correctamente', 'success');
        resetForm();
      } catch (err) {
        const details = classifyWallpaperUploadError(err);
        setFormError(details.message);
        setQuotaErrorHit(details.isQuotaExceeded);
        onNotify?.('Error al actualizar el fondo', 'error');
      } finally {
        setUploadProgress(null);
      }
      return;
    }

    // 2. Bulk Publish mode
    if (queuedItems.length === 0) {
      setFormError('Agrega al menos una imagen antes de publicar.');
      return;
    }

    const total = queuedItems.length;
    setUploadProgress({ done: 0, total });

    // Compute per-category sequence counters starting after existing count
    const categorySeq: Record<WallpaperCategory, number> = {
      'dynamic-island': counts['dynamic-island'],
      notch: counts.notch,
      universal: counts.universal,
    };

    const baseTimestamp = Date.now();
    const remainingFailed: QueuedWallpaperItem[] = [];
    let successCount = 0;
    let lastErrorMessage = '';
    let hitQuota = false;
    let wasCancelled = false;

    for (let i = 0; i < queuedItems.length; i++) {
      if (cancelUploadRef.current) {
        wasCancelled = true;
        remainingFailed.push(...queuedItems.slice(i));
        break;
      }

      const item = queuedItems[i];
      categorySeq[item.category] += 1;
      const autoTitle = generateDefaultWallpaperTitle(item.category, categorySeq[item.category]);

      try {
        await saveWallpaper({
          title: autoTitle,
          category: item.category,
          imageUrl: item.prepared.previewDataUrl,
          originalDataUrl: item.prepared.originalDataUrl,
          hdWidth: item.prepared.width,
          hdHeight: item.prepared.height,
          hdFileSize: item.prepared.fileSize,
          hdMimeType: item.prepared.mimeType,
          subtitle: '',
          featured: item.featured,
          createdAt: baseTimestamp + i,
        });
        successCount += 1;
      } catch (err) {
        const details = classifyWallpaperUploadError(err);
        lastErrorMessage = details.message;
        remainingFailed.push(item);

        if (details.isFatalForBatch) {
          hitQuota = details.isQuotaExceeded;
          remainingFailed.push(...queuedItems.slice(i + 1));
          setUploadProgress({ done: i + 1, total });
          break;
        }
      }
      setUploadProgress({ done: i + 1, total });
    }

    setUploadProgress(null);

    if (remainingFailed.length === 0) {
      onNotify?.(
        successCount === 1
          ? '1 fondo publicado en máxima calidad'
          : `${successCount} fondos publicados en máxima calidad`,
        'success'
      );
      resetForm();
    } else {
      setQueuedItems(remainingFailed);
      setSelectedQueueId(remainingFailed[0]?.tempId || null);
      setQuotaErrorHit(hitQuota);

      if (wasCancelled) {
        setFormError(
          successCount > 0
            ? `Subida detenida. Se publicaron ${successCount} fondo(s) y quedaron ${remainingFailed.length} en cola.`
            : `Subida cancelada. Quedan ${remainingFailed.length} fondo(s) en cola.`
        );
        onNotify?.('Subida detenida', 'success');
      } else {
        const prefix =
          successCount > 0
            ? `Se publicaron ${successCount} fondo(s), quedaron ${remainingFailed.length} pendientes. `
            : '';
        setFormError(`${prefix}${lastErrorMessage || 'No se pudieron subir los fondos seleccionados.'}`);
        onNotify?.(
          hitQuota
            ? 'Límite diario de Firebase alcanzado'
            : successCount > 0
              ? `${successCount} publicados · ${remainingFailed.length} pendientes`
              : 'Error al subir los fondos',
          'error'
        );
      }
    }
  };

  const handleToggleFeatured = async (wallpaper: Wallpaper) => {
    try {
      await saveWallpaper({
        id: wallpaper.id,
        title: wallpaper.title,
        category: wallpaper.category,
        imageUrl: wallpaper.imageUrl,
        hdWidth: wallpaper.hdWidth,
        hdHeight: wallpaper.hdHeight,
        hdFileSize: wallpaper.hdFileSize,
        hdMimeType: wallpaper.hdMimeType,
        existingHdChunkCount: wallpaper.hdChunkCount,
        subtitle: wallpaper.subtitle || '',
        featured: !wallpaper.featured,
        createdAt: wallpaper.createdAt,
      });
      onNotify?.(
        !wallpaper.featured
          ? 'Marcado como destacado en la portada'
          : 'Quitado de destacados de portada',
        'success'
      );
    } catch {
      onNotify?.('No se pudo actualizar el estado destacado', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await deleteWallpaper(deleteConfirm.id);
      if (editingId === deleteConfirm.id) resetForm();
      onNotify?.('Fondo eliminado de la galería', 'success');
      setDeleteConfirm(null);
    } catch {
      onNotify?.('No se pudo eliminar el fondo', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleRestoreStarters = async () => {
    try {
      await restoreStarterWallpapers();
      onNotify?.('Fondos iniciales restaurados', 'success');
    } catch {
      onNotify?.('No se pudieron restaurar los fondos iniciales', 'error');
    }
  };

  // Active mockup preview source & category (uses crisp Retina preview to keep browser memory fast)
  const livePreviewImage = editingId
    ? editImageUrl
    : activeQueueItem?.prepared.previewDataUrl || '';

  const livePreviewCategory: WallpaperCategory = editingId
    ? category
    : activeQueueItem?.category || category;

  const livePreviewResolution = useMemo(() => {
    if (editingId) {
      const w = editPreparedUpload?.width ?? editingWallpaper?.hdWidth;
      const h = editPreparedUpload?.height ?? editingWallpaper?.hdHeight;
      const bytes = editPreparedUpload?.fileSize ?? editingWallpaper?.hdFileSize;
      if (w && h) {
        const sizeStr = formatBytes(bytes);
        return `${w} × ${h} px${sizeStr ? ` · ${sizeStr}` : ''}`;
      }
      return null;
    }
    if (activeQueueItem) {
      const { width, height, fileSize } = activeQueueItem.prepared;
      const sizeStr = formatBytes(fileSize);
      return `${width} × ${height} px${sizeStr ? ` · ${sizeStr}` : ''}`;
    }
    return null;
  }, [editingId, editPreparedUpload, editingWallpaper, activeQueueItem]);

  return (
    <div className="space-y-8">
      {/* Bulk Upload & Live Preview Studio */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-apple-text tracking-tight">
              {editingId ? 'Editar fondo de pantalla' : 'Subir fondos en lote para iPhone'}
            </h2>
            <p className="text-sm text-apple-gray mt-1">
              {editingId
                ? 'Actualiza la categoría, el estado en portada o reemplaza la imagen en máxima calidad.'
                : 'Selecciona o arrastra varias imágenes a la vez. Se guardan en calidad original con nombre automático (oculto para los clientes).'}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <a
              href="/fondos"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-apple-bg hover:bg-gray-200/80 text-xs font-medium text-apple-text transition-colors whitespace-nowrap"
            >
              <span>Ver página pública</span>
              <ExternalLink size={14} />
            </a>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gray-100 hover:bg-gray-200 text-xs font-medium text-apple-text transition-colors cursor-pointer whitespace-nowrap"
              >
                <X size={14} />
                <span>Cancelar edición</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Fields */}
          <div className="lg:col-span-7 space-y-5">
            {/* Category Selector (applied automatically to uploaded batch) */}
            <div>
              <label className="block text-sm font-medium text-apple-text mb-2">
                {editingId
                  ? 'Tipo de pantalla / Isla Dinámica'
                  : 'Tipo de pantalla para este lote'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {WALLPAPER_CATEGORIES.map((cat) => {
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryChange(cat.id)}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-apple-text text-white border-apple-text shadow-xs'
                          : 'bg-apple-bg/70 text-apple-text border-black/5 hover:border-black/15'
                      }`}
                    >
                      <div className="text-sm font-semibold">{cat.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          isSelected ? 'text-white/75' : 'text-apple-gray'
                        }`}
                      >
                        {cat.compatibility}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drag & Drop Multi-File Uploader */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className="block text-sm font-medium text-apple-text">
                  {editingId
                    ? 'Imagen del fondo (máxima calidad)'
                    : 'Imágenes del lote (puedes seleccionar varias)'}
                </label>
                {!editingId && queuedItems.length > 0 && (
                  <span className="text-xs font-medium text-apple-blue tabular-nums">
                    {queuedItems.length}{' '}
                    {queuedItems.length === 1 ? 'imagen lista' : 'imágenes listas'}
                  </span>
                )}
              </div>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`relative rounded-2xl border-2 border-dashed p-5 transition-colors ${
                  dragActive
                    ? 'border-apple-blue bg-blue-50/40'
                    : 'border-gray-200 bg-apple-bg/60 hover:border-gray-300'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple={!editingId}
                  onChange={(e) => handleFilesSelection(e.target.files)}
                  className="hidden"
                  id="wallpaper-file-upload"
                />

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 text-center sm:text-left">
                    <div className="w-11 h-11 rounded-2xl bg-white border border-black/5 flex items-center justify-center text-apple-blue shrink-0">
                      {isProcessing ? (
                        <Loader2 size={20} className="animate-spin" />
                      ) : editingId ? (
                        <Upload size={20} />
                      ) : (
                        <Images size={20} />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-apple-text">
                        {isProcessing
                          ? `Preparando ${processingProgress.done} de ${processingProgress.total} en calidad original...`
                          : editingId
                            ? 'Imagen actual lista en máxima calidad'
                            : queuedItems.length > 0
                              ? 'Arrastra más fondos o agrega otro bloque'
                              : 'Arrastra varios fondos aquí o selecciónalos'}
                      </p>
                      <p className="text-xs text-apple-gray mt-0.5 tabular-nums">
                        PNG, JPG o WebP · Calidad original conservada (hasta 10 MB c/u) · Nombre automático
                      </p>
                    </div>
                  </div>

                  <label
                    htmlFor="wallpaper-file-upload"
                    className="px-4 py-2.5 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-xs font-medium text-apple-text transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  >
                    {editingId
                      ? 'Cambiar imagen'
                      : queuedItems.length > 0
                        ? 'Agregar más'
                        : 'Elegir imágenes'}
                  </label>
                </div>
              </div>
            </div>

            {/* Queued Bulk Items Grid */}
            {!editingId && queuedItems.length > 0 && (
              <div className="rounded-2xl bg-apple-bg/60 border border-black/5 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-apple-gray">
                    Cola de subida · Toca cualquiera para previsualizar en el iPhone
                  </span>
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={isSaving}
                    className="text-xs font-medium text-apple-gray hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Vaciar cola
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[300px] overflow-y-auto pr-1">
                  {queuedItems.map((item, idx) => {
                    const isSelected = activeQueueItem?.tempId === item.tempId;
                    return (
                      <div
                        key={item.tempId}
                        onClick={() => setSelectedQueueId(item.tempId)}
                        className={`relative rounded-xl bg-white p-2 border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-apple-blue ring-2 ring-apple-blue/20'
                            : 'border-black/5 hover:border-black/15'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeQueueItem(item.tempId);
                          }}
                          disabled={isSaving}
                          aria-label="Quitar de la cola"
                          className="absolute -top-1.5 -right-1.5 z-10 w-6 h-6 rounded-full bg-apple-text text-white hover:bg-red-600 flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                        >
                          <X size={12} />
                        </button>

                        <div className="aspect-[9/16] rounded-lg overflow-hidden bg-black mb-2">
                          <img
                            src={item.prepared.previewDataUrl}
                            alt={`Fondo en cola ${idx + 1}`}
                            className="w-full h-full object-cover block"
                          />
                        </div>

                        <p className="text-[10px] text-apple-gray tabular-nums truncate">
                          {item.prepared.width}×{item.prepared.height} ·{' '}
                          {formatBytes(item.prepared.fileSize)}
                        </p>

                        <select
                          aria-label="Categoría de este fondo"
                          value={item.category}
                          disabled={isSaving}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            updateQueueItemCategory(
                              item.tempId,
                              e.target.value as WallpaperCategory
                            )
                          }
                          className="mt-1.5 w-full text-[11px] font-medium text-apple-text bg-apple-bg rounded-lg px-2 py-1 border border-black/5 outline-none focus:border-apple-blue cursor-pointer"
                        >
                          {WALLPAPER_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Featured Toggle */}
            <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-apple-bg/70 border border-black/5 cursor-pointer">
              <div>
                <span className="text-sm font-medium text-apple-text block">
                  Destacar en la página principal
                </span>
                <span className="text-xs text-apple-gray">
                  Los fondos destacados aparecen en la tarjeta de vista previa del inicio.
                </span>
              </div>
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => handleFeaturedChange(e.target.checked)}
                className="w-5 h-5 accent-apple-blue rounded cursor-pointer shrink-0"
              />
            </label>

            {/* Live Bulk Upload Progress Bar */}
            {uploadProgress && (
              <div className="rounded-2xl bg-apple-bg/80 border border-black/5 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-apple-text tabular-nums">
                  <span>
                    Subiendo en máxima calidad ({uploadProgress.done} de {uploadProgress.total})...
                  </span>
                  <div className="flex items-center gap-3">
                    <span>
                      {Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%
                    </span>
                    {uploadProgress.total > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          cancelUploadRef.current = true;
                        }}
                        className="text-red-600 hover:text-red-700 font-medium cursor-pointer whitespace-nowrap"
                      >
                        Detener
                      </button>
                    )}
                  </div>
                </div>
                <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-apple-blue rounded-full transition-all duration-200"
                    style={{
                      width: `${Math.round(
                        (uploadProgress.done / Math.max(1, uploadProgress.total)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {formError && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-2xl px-4 py-3 space-y-2">
                <p>{formError}</p>
                {quotaErrorHit && (
                  <a
                    href={FIRESTORE_UPGRADE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 underline hover:text-red-900"
                  >
                    <span>Abrir consola de Firebase Firestore</span>
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={
                  isSaving ||
                  isProcessing ||
                  (editingId ? !editImageUrl : queuedItems.length === 0)
                }
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-apple-blue hover:bg-apple-blue-hover text-white rounded-full text-sm font-medium transition-colors shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isSaving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : editingId ? (
                  <Check size={17} />
                ) : (
                  <Plus size={17} />
                )}
                <span>
                  {isSaving
                    ? uploadProgress && uploadProgress.total > 1
                      ? `Subiendo ${uploadProgress.done}/${uploadProgress.total}...`
                      : 'Subiendo en calidad original...'
                    : editingId
                      ? 'Guardar cambios'
                      : queuedItems.length > 1
                        ? `Publicar ${queuedItems.length} fondos`
                        : queuedItems.length === 1
                          ? 'Publicar 1 fondo'
                          : 'Publicar fondos'}
                </span>
              </button>
              {!editingId && queuedItems.length > 0 && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={resetForm}
                  className="px-5 py-3.5 bg-gray-100 hover:bg-gray-200 text-apple-text rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  Limpiar cola
                </button>
              )}
            </div>
          </div>

          {/* Live iPhone Mockup Preview */}
          <div className="lg:col-span-5 bg-apple-bg/70 rounded-3xl p-6 border border-black/5 flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-apple-gray">
                Vista previa · {CATEGORY_MAP[livePreviewCategory].label}
              </span>
              <button
                type="button"
                onClick={() => setPreviewWithClock((prev) => !prev)}
                className="text-xs font-medium text-apple-blue hover:text-apple-blue-hover cursor-pointer whitespace-nowrap"
              >
                {previewWithClock ? 'Ocultar reloj' : 'Mostrar reloj'}
              </button>
            </div>

            <div className="w-[196px] sm:w-[212px]">
              <IPhoneMockup
                imageUrl={livePreviewImage}
                title="Vista previa del fondo"
                category={livePreviewCategory}
                showLockScreen={previewWithClock}
                size="card"
              />
            </div>

            <p className="text-[11px] text-apple-gray text-center mt-4 max-w-[240px] tabular-nums">
              {livePreviewResolution
                ? `Calidad original · ${livePreviewResolution}`
                : `Así verá el visitante cada fondo con el recorte de ${CATEGORY_MAP[livePreviewCategory].label.toLowerCase()}.`}
            </p>
          </div>
        </form>
      </div>

      {/* Published Wallpapers Library */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl font-semibold text-apple-text">
              Fondos publicados ({wallpapers.length})
            </h3>
            <p className="text-sm text-apple-gray mt-0.5">
              Filtra por categoría, marca tus favoritos para portada, edita o elimina fondos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasHiddenStarters && (
              <button
                type="button"
                onClick={handleRestoreStarters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-apple-bg hover:bg-gray-200/80 text-xs font-medium text-apple-text transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw size={14} />
                <span>Restaurar iniciales</span>
              </button>
            )}

            <div className="inline-flex items-center gap-1 p-1 bg-apple-bg rounded-xl border border-black/5 overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setFilterCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  filterCategory === 'all'
                    ? 'bg-white text-apple-text shadow-xs'
                    : 'text-apple-gray hover:text-apple-text'
                }`}
              >
                Todos ({counts.all})
              </button>
              {WALLPAPER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilterCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    filterCategory === cat.id
                      ? 'bg-white text-apple-text shadow-xs'
                      : 'text-apple-gray hover:text-apple-text'
                  }`}
                >
                  {cat.shortLabel} ({counts[cat.id]})
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredWallpapers.length === 0 ? (
          <div className="text-center py-14 border-2 border-dashed border-gray-200 rounded-2xl text-apple-gray text-sm">
            No hay fondos publicados en esta categoría todavía. Sube el primero arriba.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredWallpapers.map((wp) => (
              <div
                key={wp.id}
                className="rounded-2xl border border-black/5 bg-apple-bg/50 p-3.5 flex flex-col justify-between"
              >
                <div>
                  <div className="max-w-[148px] mx-auto mb-3">
                    <IPhoneMockup
                      imageUrl={wp.imageUrl}
                      title={wp.title}
                      category={wp.category}
                      size="mini"
                    />
                  </div>
                  <h4 className="text-sm font-semibold text-apple-text truncate">{wp.title}</h4>
                  <p className="text-xs text-apple-gray truncate mt-0.5 tabular-nums">
                    {CATEGORY_MAP[wp.category].label}
                    {wp.hdWidth && wp.hdHeight ? ` · ${wp.hdWidth}×${wp.hdHeight}` : ''}
                    {wp.featured ? ' · Portada' : ''}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-black/5 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => handleToggleFeatured(wp)}
                    title={wp.featured ? 'Quitar de portada' : 'Destacar en portada'}
                    className={`p-2 rounded-xl transition-colors cursor-pointer ${
                      wp.featured
                        ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
                        : 'text-apple-gray hover:text-amber-500 hover:bg-white'
                    }`}
                  >
                    <Star size={15} className={wp.featured ? 'fill-amber-400' : ''} />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(wp)}
                      title="Editar fondo"
                      className="p-2 rounded-xl text-apple-gray hover:text-apple-blue hover:bg-white transition-colors cursor-pointer"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm(wp)}
                      title="Eliminar fondo"
                      className="p-2 rounded-xl text-apple-gray hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/35 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-7 max-w-sm w-full shadow-2xl border border-black/5">
            <h3 className="text-xl font-semibold text-apple-text mb-2">¿Eliminar fondo?</h3>
            <p className="text-sm text-apple-gray mb-6">
              Se eliminará este fondo de{' '}
              <span className="font-semibold text-apple-text">
                {CATEGORY_MAP[deleteConfirm.category].label}
              </span>{' '}
              de la galería pública.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-apple-text rounded-xl text-sm font-medium transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
