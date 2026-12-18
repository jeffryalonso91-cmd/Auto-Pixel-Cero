import React, { useState, useMemo, useRef } from 'react';
import {
  Check,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import IPhoneMockup from './IPhoneMockup';
import {
  CATEGORY_MAP,
  deleteWallpaper,
  processWallpaperImage,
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

export default function AdminWallpapers({ wallpapers, onNotify }: AdminWallpapersProps) {
  const [filterCategory, setFilterCategory] = useState<AdminFilter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WallpaperCategory>('dynamic-island');
  const [subtitle, setSubtitle] = useState('');
  const [featured, setFeatured] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [previewWithClock, setPreviewWithClock] = useState(true);
  const [processingImage, setProcessingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Wallpaper | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('dynamic-island');
    setSubtitle('');
    setFeatured(true);
    setImageUrl('');
    setFormError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startEdit = (wallpaper: Wallpaper) => {
    setEditingId(wallpaper.id);
    setTitle(wallpaper.title);
    setCategory(wallpaper.category);
    setSubtitle(wallpaper.subtitle || '');
    setFeatured(Boolean(wallpaper.featured));
    setImageUrl(wallpaper.imageUrl);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileSelection = async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
      return;
    }

    setFormError(null);
    setProcessingImage(true);
    try {
      const optimized = await processWallpaperImage(file);
      setImageUrl(optimized);
      if (!title.trim()) {
        const cleanName = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim()
          .slice(0, 60);
        if (cleanName) {
          setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
        }
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo procesar la imagen seleccionada.'
      );
    } finally {
      setProcessingImage(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelection(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!imageUrl) {
      setFormError('Sube una imagen antes de publicar el fondo.');
      return;
    }

    setSaving(true);
    try {
      const existing = editingId ? wallpapers.find((w) => w.id === editingId) : undefined;
      await saveWallpaper({
        id: editingId || undefined,
        title: title.trim() || 'Fondo Pixel Cero',
        category,
        imageUrl,
        subtitle: subtitle.trim(),
        featured,
        createdAt: existing?.createdAt || Date.now(),
      });

      onNotify?.(
        editingId
          ? 'Fondo actualizado correctamente'
          : 'Fondo publicado en la galería de iPhone',
        'success'
      );
      resetForm();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo guardar el fondo. Intenta de nuevo.';
      setFormError(msg);
      onNotify?.('Error al guardar el fondo', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (wallpaper: Wallpaper) => {
    try {
      await saveWallpaper({
        id: wallpaper.id,
        title: wallpaper.title,
        category: wallpaper.category,
        imageUrl: wallpaper.imageUrl,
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

  return (
    <div className="space-y-8">
      {/* Upload & Live Preview Studio */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-apple-text tracking-tight">
              {editingId ? 'Editar fondo de pantalla' : 'Subir nuevo fondo para iPhone'}
            </h2>
            <p className="text-sm text-apple-gray mt-1">
              Sube tu imagen, elige el tipo de pantalla y revisa en vivo cómo se ve con el recorte del iPhone.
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
            {/* Drag & Drop Image Uploader */}
            <div>
              <label className="block text-sm font-medium text-apple-text mb-2">
                Imagen del fondo (vertical recomendada 9:19.5)
              </label>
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
                  onChange={(e) => handleFileSelection(e.target.files?.[0])}
                  className="hidden"
                  id="wallpaper-file-upload"
                />

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 text-center sm:text-left">
                    <div className="w-11 h-11 rounded-2xl bg-white border border-black/5 flex items-center justify-center text-apple-blue shrink-0">
                      <Upload size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-apple-text">
                        {processingImage
                          ? 'Optimizando imagen en alta nitidez...'
                          : imageUrl
                            ? 'Imagen lista para publicar'
                            : 'Arrastra una imagen o selecciónala'}
                      </p>
                      <p className="text-xs text-apple-gray mt-0.5">
                        JPG, PNG o WebP · Se optimiza automáticamente para iPhone Retina
                      </p>
                    </div>
                  </div>

                  <label
                    htmlFor="wallpaper-file-upload"
                    className="px-4 py-2.5 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-xs font-medium text-apple-text transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  >
                    {imageUrl ? 'Cambiar imagen' : 'Elegir archivo'}
                  </label>
                </div>
              </div>
            </div>

            {/* Category Selector */}
            <div>
              <label className="block text-sm font-medium text-apple-text mb-2">
                Tipo de pantalla / Isla Dinámica
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {WALLPAPER_CATEGORIES.map((cat) => {
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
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

            {/* Title & Optional Subtitle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-apple-text mb-1.5">
                  Título del fondo
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Eclipse Titanio"
                  className="w-full px-4 py-3 bg-apple-bg rounded-2xl border border-transparent focus:border-apple-blue focus:bg-white outline-none transition-all text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-apple-text mb-1.5">
                  Nota breve (opcional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ej. Ideal para iPhone 16 Pro oscuro"
                  className="w-full px-4 py-3 bg-apple-bg rounded-2xl border border-transparent focus:border-apple-blue focus:bg-white outline-none transition-all text-sm"
                />
              </div>
            </div>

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
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-5 h-5 accent-apple-blue rounded cursor-pointer shrink-0"
              />
            </label>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={saving || processingImage}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-apple-blue hover:bg-apple-blue-hover text-white rounded-full text-sm font-medium transition-colors shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {editingId ? <Check size={17} /> : <Plus size={17} />}
                <span>
                  {saving
                    ? 'Guardando...'
                    : editingId
                      ? 'Guardar cambios'
                      : 'Publicar fondo'}
                </span>
              </button>
              {(imageUrl || title || subtitle) && !editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-3.5 bg-gray-100 hover:bg-gray-200 text-apple-text rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          {/* Live iPhone Mockup Preview */}
          <div className="lg:col-span-5 bg-apple-bg/70 rounded-3xl p-6 border border-black/5 flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-apple-gray">
                Vista previa en vivo · {CATEGORY_MAP[category].label}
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
                imageUrl={imageUrl}
                title={title || 'Vista previa del fondo'}
                category={category}
                showLockScreen={previewWithClock}
                size="card"
              />
            </div>

            <p className="text-[11px] text-apple-gray text-center mt-4 max-w-[230px]">
              Así verá el visitante el fondo con el recorte de {CATEGORY_MAP[category].label.toLowerCase()}.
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
                  <p className="text-xs text-apple-gray truncate mt-0.5">
                    {CATEGORY_MAP[wp.category].label}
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
              Se eliminará <span className="font-semibold text-apple-text">"{deleteConfirm.title}"</span> de la galería pública de fondos.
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
