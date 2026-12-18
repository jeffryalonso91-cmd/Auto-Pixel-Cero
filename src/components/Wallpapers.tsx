import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import Header from './Header';
import Footer from './Footer';
import IPhoneMockup, { MockupCutout } from './IPhoneMockup';
import {
  CATEGORY_MAP,
  downloadWallpaperFile,
  Wallpaper,
  WALLPAPER_CATEGORIES,
  WallpaperCategory,
} from '../wallpapers';

interface WallpapersProps {
  wallpapers: Wallpaper[];
  onBack: () => void;
  onNavigate?: (route: string) => void;
}

type FilterOption = 'all' | WallpaperCategory;

export default function Wallpapers({ wallpapers, onBack, onNavigate }: WallpapersProps) {
  const [selectedFilter, setSelectedFilter] = useState<FilterOption>('all');
  const [activeWallpaperId, setActiveWallpaperId] = useState<string | null>(null);
  const [showLockClock, setShowLockClock] = useState(true);
  const [previewCutout, setPreviewCutout] = useState<MockupCutout>('dynamic-island');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const countsByCategory = useMemo(() => {
    const counts: Record<FilterOption, number> = {
      all: wallpapers.length,
      'dynamic-island': 0,
      notch: 0,
      universal: 0,
    };
    for (const item of wallpapers) {
      if (item.category in counts) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [wallpapers]);

  const filteredWallpapers = useMemo(() => {
    if (selectedFilter === 'all') return wallpapers;
    return wallpapers.filter((w) => w.category === selectedFilter);
  }, [wallpapers, selectedFilter]);

  const activeIndex = useMemo(() => {
    if (!activeWallpaperId) return -1;
    return filteredWallpapers.findIndex((w) => w.id === activeWallpaperId);
  }, [filteredWallpapers, activeWallpaperId]);

  const activeWallpaper = activeIndex >= 0 ? filteredWallpapers[activeIndex] : null;

  const openPreview = (wallpaper: Wallpaper) => {
    setActiveWallpaperId(wallpaper.id);
    setShowLockClock(true);
    setPreviewCutout(wallpaper.category === 'notch' ? 'notch' : 'dynamic-island');
    setShareCopied(false);
  };

  const closePreview = useCallback(() => {
    setActiveWallpaperId(null);
  }, []);

  const showPrev = useCallback(() => {
    if (filteredWallpapers.length <= 1 || activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + filteredWallpapers.length) % filteredWallpapers.length;
    const prevItem = filteredWallpapers[prevIdx];
    setActiveWallpaperId(prevItem.id);
    setPreviewCutout(prevItem.category === 'notch' ? 'notch' : 'dynamic-island');
  }, [filteredWallpapers, activeIndex]);

  const showNext = useCallback(() => {
    if (filteredWallpapers.length <= 1 || activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % filteredWallpapers.length;
    const nextItem = filteredWallpapers[nextIdx];
    setActiveWallpaperId(nextItem.id);
    setPreviewCutout(nextItem.category === 'notch' ? 'notch' : 'dynamic-island');
  }, [filteredWallpapers, activeIndex]);

  useEffect(() => {
    if (!activeWallpaper) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreview();
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeWallpaper, closePreview, showPrev, showNext]);

  const handleDownload = async (wallpaper: Wallpaper, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDownloadingId(wallpaper.id);
    try {
      await downloadWallpaperFile(wallpaper);
      setDownloadedId(wallpaper.id);
      window.setTimeout(() => {
        setDownloadedId((current) => (current === wallpaper.id ? null : current));
      }, 2400);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleShare = async (wallpaper: Wallpaper) => {
    const shareUrl = `${window.location.origin}/fondos`;
    const shareText = `Mira este fondo "${wallpaper.title}" para iPhone en Pixel Cero`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${wallpaper.title} — Fondos Pixel Cero`,
          text: shareText,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const activeCategoryMeta =
    selectedFilter !== 'all' ? CATEGORY_MAP[selectedFilter] : null;

  return (
    <div className="min-h-screen bg-apple-bg text-apple-text flex flex-col selection:bg-apple-blue selection:text-white">
      <Header onNavigate={onNavigate} />

      <main className="flex-1 pt-24 sm:pt-28 pb-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          {/* Top Back Action + Editorial Intro */}
          <div className="mb-10 sm:mb-12">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-medium text-apple-gray hover:text-apple-text transition-colors mb-6 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft size={16} />
              <span>Volver a la tienda</span>
            </button>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-apple-gray mb-2.5">
                  Colección Pixel Cero <span aria-hidden="true">&middot;</span> Descarga gratuita en HD
                </p>
                <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-apple-text [text-wrap:balance]">
                  Fondos de pantalla para tu iPhone
                </h1>
                <p className="mt-3 text-base sm:text-lg text-apple-gray leading-relaxed">
                  Explora diseños seleccionados según la pantalla de tu iPhone, pruébalos con el reloj de bloqueo en vivo y descárgalos al instante.
                </p>
              </div>

              <div className="text-sm text-apple-gray tabular-nums shrink-0">
                <span className="font-semibold text-apple-text">{filteredWallpapers.length}</span>{' '}
                {filteredWallpapers.length === 1 ? 'fondo disponible' : 'fondos disponibles'}
              </div>
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-black/5">
            <div
              role="tablist"
              aria-label="Filtrar fondos por tipo de pantalla"
              className="inline-flex items-center gap-1 p-1 bg-white rounded-2xl border border-black/5 shadow-xs overflow-x-auto max-w-full"
            >
              <button
                role="tab"
                aria-selected={selectedFilter === 'all'}
                onClick={() => setSelectedFilter('all')}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedFilter === 'all'
                    ? 'bg-apple-text text-white shadow-xs'
                    : 'text-apple-gray hover:text-apple-text'
                }`}
              >
                Todos <span className="ml-1 opacity-75 tabular-nums">{countsByCategory.all}</span>
              </button>

              {WALLPAPER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={selectedFilter === cat.id}
                  onClick={() => setSelectedFilter(cat.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedFilter === cat.id
                      ? 'bg-apple-text text-white shadow-xs'
                      : 'text-apple-gray hover:text-apple-text'
                  }`}
                >
                  {cat.label}{' '}
                  <span className="ml-1 opacity-75 tabular-nums">{countsByCategory[cat.id]}</span>
                </button>
              ))}
            </div>

            <p className="text-xs sm:text-sm text-apple-gray">
              {activeCategoryMeta
                ? `${activeCategoryMeta.compatibility} · ${activeCategoryMeta.description}`
                : 'Toca cualquier diseño para verlo en tu iPhone con hora real y descargarlo.'}
            </p>
          </div>

          {/* Wallpapers Grid */}
          {filteredWallpapers.length === 0 ? (
            <div className="bg-white rounded-3xl border border-black/5 p-12 sm:p-16 text-center max-w-xl mx-auto my-8">
              <div className="w-14 h-14 rounded-2xl bg-apple-bg text-apple-gray flex items-center justify-center mx-auto mb-4">
                <Smartphone size={26} strokeWidth={1.6} />
              </div>
              <h2 className="text-xl font-semibold text-apple-text mb-2">
                Aún no hay fondos en esta categoría
              </h2>
              <p className="text-sm text-apple-gray mb-6">
                Pronto agregaremos nuevos diseños para{' '}
                {activeCategoryMeta ? activeCategoryMeta.label : 'esta sección'}. Mientras tanto puedes ver todos los fondos disponibles.
              </p>
              {selectedFilter !== 'all' && (
                <button
                  onClick={() => setSelectedFilter('all')}
                  className="px-5 py-2.5 bg-apple-blue hover:bg-apple-blue-hover text-white rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Ver todos los fondos
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
              {filteredWallpapers.map((wallpaper) => {
                const catMeta = CATEGORY_MAP[wallpaper.category];
                const isDownloaded = downloadedId === wallpaper.id;

                return (
                  <motion.article
                    key={wallpaper.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="group flex flex-col"
                  >
                    {/* Interactive iPhone Frame Card */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => openPreview(wallpaper)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openPreview(wallpaper);
                        }
                      }}
                      aria-label={`Previsualizar fondo ${wallpaper.title}`}
                      className="relative bg-white rounded-[28px] sm:rounded-[32px] p-4 sm:p-5 border border-black/5 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apple-blue"
                    >
                      <div className="max-w-[205px] mx-auto">
                        <IPhoneMockup
                          imageUrl={wallpaper.imageUrl}
                          title={wallpaper.title}
                          category={wallpaper.category}
                          size="card"
                        />
                      </div>

                      {/* Subtle quick-download button */}
                      <button
                        type="button"
                        onClick={(e) => handleDownload(wallpaper, e)}
                        disabled={downloadingId === wallpaper.id}
                        aria-label={`Descargar ${wallpaper.title}`}
                        title="Descargar fondo"
                        className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 hover:bg-apple-blue text-apple-text hover:text-white border border-black/5 shadow-xs flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {isDownloaded ? <Check size={16} /> : <Download size={16} />}
                      </button>
                    </div>

                    {/* Clean Unboxed Metadata */}
                    <div className="mt-3.5 px-1 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-semibold text-apple-text truncate">
                          {wallpaper.title}
                        </h2>
                        <p className="text-xs text-apple-gray mt-0.5 truncate">
                          {catMeta.label} <span aria-hidden="true">&middot;</span> Alta resolución
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPreview(wallpaper)}
                        className="text-xs font-medium text-apple-blue hover:text-apple-blue-hover transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
                      >
                        Probar
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

          {/* Subtle Conversion Bridge back to Available iPhones */}
          <div className="mt-16 bg-white rounded-3xl border border-black/5 p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="text-xs font-medium text-apple-gray mb-1.5">
                Pixel Cero Costa Rica <span aria-hidden="true">&middot;</span> Entrega inmediata y apartado 25%
              </p>
              <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-apple-text">
                ¿Estrenando fondo o buscando cambiar de iPhone?
              </h3>
              <p className="text-sm text-apple-gray mt-1 max-w-xl">
                Revisa los iPhones seminuevos disponibles hoy con 2 meses de garantía local y envíos a todo Costa Rica.
              </p>
            </div>
            <a
              href="/#catalog"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) {
                  onNavigate('/#catalog');
                } else {
                  onBack();
                }
              }}
              className="px-6 py-3.5 rounded-full bg-apple-text hover:bg-black text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-center cursor-pointer"
            >
              Ver iPhones disponibles
            </a>
          </div>
        </div>
      </main>

      <Footer onNavigate={onNavigate} />

      {/* Interactive iPhone Lock Screen Preview Modal */}
      <AnimatePresence>
        {activeWallpaper && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
            onClick={closePreview}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white rounded-[32px] border border-black/10 shadow-2xl w-full max-w-4xl overflow-hidden my-auto"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={closePreview}
                aria-label="Cerrar vista previa"
                className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-apple-bg hover:bg-gray-200 text-apple-text flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={19} />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Left Column: Realistic iPhone Stage */}
                <div className="md:col-span-6 bg-apple-bg/80 p-6 sm:p-8 flex flex-col items-center justify-center relative">
                  {filteredWallpapers.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={showPrev}
                        aria-label="Fondo anterior"
                        className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-apple-text shadow-sm border border-black/5 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={showNext}
                        aria-label="Fondo siguiente"
                        className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-apple-text shadow-sm border border-black/5 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}

                  <div className="w-[238px] sm:w-[264px]">
                    <IPhoneMockup
                      imageUrl={activeWallpaper.imageUrl}
                      title={activeWallpaper.title}
                      category={activeWallpaper.category}
                      cutoutOverride={previewCutout}
                      showLockScreen={showLockClock}
                      size="preview"
                    />
                  </div>
                </div>

                {/* Right Column: Controls, Info & Download */}
                <div className="md:col-span-6 p-6 sm:p-9 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-medium text-apple-gray mb-2">
                      {CATEGORY_MAP[activeWallpaper.category].label}{' '}
                      <span aria-hidden="true">&middot;</span>{' '}
                      {CATEGORY_MAP[activeWallpaper.category].compatibility}
                    </p>

                    <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-apple-text pr-8 [text-wrap:balance]">
                      {activeWallpaper.title}
                    </h2>

                    {activeWallpaper.subtitle && (
                      <p className="text-sm sm:text-base text-apple-gray mt-2.5 leading-relaxed">
                        {activeWallpaper.subtitle}
                      </p>
                    )}

                    {/* Interactive Preview Controls */}
                    <div className="mt-7 space-y-5">
                      <div>
                        <span className="block text-xs font-medium text-apple-gray mb-2">
                          Vista previa
                        </span>
                        <div className="inline-flex items-center gap-1 p-1 bg-apple-bg rounded-xl border border-black/5">
                          <button
                            type="button"
                            onClick={() => setShowLockClock(true)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                              showLockClock
                                ? 'bg-white text-apple-text shadow-xs'
                                : 'text-apple-gray hover:text-apple-text'
                            }`}
                          >
                            <Clock size={14} />
                            <span>Con reloj</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowLockClock(false)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                              !showLockClock
                                ? 'bg-white text-apple-text shadow-xs'
                                : 'text-apple-gray hover:text-apple-text'
                            }`}
                          >
                            <Eye size={14} />
                            <span>Vista limpia</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-apple-gray mb-2">
                          Simular recorte de pantalla
                        </span>
                        <div className="inline-flex items-center gap-1 p-1 bg-apple-bg rounded-xl border border-black/5">
                          <button
                            type="button"
                            onClick={() => setPreviewCutout('dynamic-island')}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                              previewCutout === 'dynamic-island'
                                ? 'bg-white text-apple-text shadow-xs'
                                : 'text-apple-gray hover:text-apple-text'
                            }`}
                          >
                            Isla Dinámica
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewCutout('notch')}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                              previewCutout === 'notch'
                                ? 'bg-white text-apple-text shadow-xs'
                                : 'text-apple-gray hover:text-apple-text'
                            }`}
                          >
                            Notch clásico
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Primary Download & Share Actions */}
                  <div className="mt-8 pt-6 border-t border-black/5 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleDownload(activeWallpaper)}
                        disabled={downloadingId === activeWallpaper.id}
                        className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-apple-blue hover:bg-apple-blue-hover text-white rounded-full text-sm font-medium transition-colors shadow-xs cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {downloadedId === activeWallpaper.id ? (
                          <>
                            <Check size={17} />
                            <span>Fondo descargado</span>
                          </>
                        ) : (
                          <>
                            <Download size={17} />
                            <span>
                              {downloadingId === activeWallpaper.id
                                ? 'Preparando...'
                                : 'Descargar fondo'}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(activeWallpaper)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-apple-bg hover:bg-gray-200/80 text-apple-text rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {shareCopied ? <Check size={16} /> : <Share2 size={16} />}
                        <span>{shareCopied ? 'Enlace copiado' : 'Compartir'}</span>
                      </button>
                    </div>

                    <p className="text-xs text-apple-gray leading-relaxed">
                      Se descarga la imagen original limpia sin reloj ni marco. En iPhone puedes abrir el archivo en Descargas de Safari y tocar{' '}
                      <span className="text-apple-text font-medium">Guardar imagen</span> para aplicarlo en tu pantalla de bloqueo.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
