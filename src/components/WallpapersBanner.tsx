import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import IPhoneMockup from './IPhoneMockup';
import { Wallpaper } from '../wallpapers';

interface WallpapersBannerProps {
  wallpapers: Wallpaper[];
  onNavigate?: (route: string) => void;
}

export default function WallpapersBanner({ wallpapers, onNavigate }: WallpapersBannerProps) {
  const showcaseItems = useMemo(() => {
    const featured = wallpapers.filter((w) => w.featured);
    const ordered = [...featured, ...wallpapers.filter((w) => !w.featured)];
    return ordered.slice(0, 3);
  }, [wallpapers]);

  const handleOpenWallpapers = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate('/fondos');
    } else {
      window.history.pushState({}, '', '/fondos');
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (wallpapers.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 px-6 max-w-7xl mx-auto" aria-labelledby="wallpapers-banner-heading">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-5xl mx-auto bg-white rounded-[32px] border border-black/5 shadow-sm overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 p-8 sm:p-12">
          {/* Editorial Copy & Primary CTA */}
          <div className="lg:col-span-6 text-left">
            <p className="text-xs font-medium text-apple-gray mb-3">
              Descarga gratuita <span aria-hidden="true">&middot;</span> Isla Dinámica, Notch y Universal
            </p>
            <h2
              id="wallpapers-banner-heading"
              className="text-2xl sm:text-4xl font-semibold tracking-tight text-apple-text [text-wrap:balance]"
            >
              Fondos de pantalla pensados para tu iPhone
            </h2>
            <p className="mt-4 text-sm sm:text-base text-apple-gray leading-relaxed max-w-lg">
              Personaliza tu pantalla de bloqueo con diseños curados según el recorte de tu equipo. Pruébalos en vivo con reloj y descárgalos en un toque.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href="/fondos"
                onClick={handleOpenWallpapers}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-apple-blue hover:bg-apple-blue-hover text-white rounded-full text-sm font-medium transition-colors shadow-xs whitespace-nowrap"
              >
                <span>Explorar fondos</span>
                <ArrowRight size={16} />
              </a>
              <span className="text-xs sm:text-sm text-apple-gray tabular-nums">
                {wallpapers.length} {wallpapers.length === 1 ? 'fondo disponible' : 'fondos disponibles'}
              </span>
            </div>
          </div>

          {/* Fanned 3-iPhone Live Preview Stage */}
          <div className="lg:col-span-6 flex items-center justify-center pt-2 lg:pt-0">
            <a
              href="/fondos"
              onClick={handleOpenWallpapers}
              aria-label="Abrir galería de fondos de pantalla para iPhone"
              className="group relative flex items-end justify-center w-full max-w-[340px] sm:max-w-[380px] h-[240px] sm:h-[270px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apple-blue rounded-3xl"
            >
              {/* Left iPhone */}
              {showcaseItems[1] && (
                <div className="w-[106px] sm:w-[122px] -mr-5 sm:-mr-6 -rotate-6 translate-y-2 transition-transform duration-300 group-hover:-rotate-8 group-hover:-translate-x-1">
                  <IPhoneMockup
                    imageUrl={showcaseItems[1].imageUrl}
                    title="Fondo para iPhone Pixel Cero"
                    category={showcaseItems[1].category}
                    size="mini"
                  />
                </div>
              )}

              {/* Center Hero iPhone */}
              {showcaseItems[0] && (
                <div className="relative z-10 w-[124px] sm:w-[144px] transition-transform duration-300 group-hover:-translate-y-1.5">
                  <IPhoneMockup
                    imageUrl={showcaseItems[0].imageUrl}
                    title="Fondo para iPhone Pixel Cero"
                    category={showcaseItems[0].category}
                    showLockScreen
                    size="card"
                  />
                </div>
              )}

              {/* Right iPhone */}
              {showcaseItems[2] && (
                <div className="w-[106px] sm:w-[122px] -ml-5 sm:-ml-6 rotate-6 translate-y-2 transition-transform duration-300 group-hover:rotate-8 group-hover:translate-x-1">
                  <IPhoneMockup
                    imageUrl={showcaseItems[2].imageUrl}
                    title="Fondo para iPhone Pixel Cero"
                    category={showcaseItems[2].category}
                    size="mini"
                  />
                </div>
              )}
            </a>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
