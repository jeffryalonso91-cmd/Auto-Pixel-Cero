import { motion } from 'motion/react';
import React, { useContext } from 'react';
import { ConfigContext } from '../App';
import { ShieldCheck, Truck, CreditCard, ArrowRight, BookmarkCheck, Plane } from 'lucide-react';
import { CostaRicaFlag } from './CostaRicaAccent';
import SocialLinks from './SocialIcons';

interface HeroProps {
  onNavigate?: (route: string) => void;
  availableCount?: number;
}

export default function Hero({ onNavigate, availableCount = 0 }: HeroProps) {
  const config = useContext(ConfigContext);

  const handleServiceScroll = (e: React.MouseEvent) => {
    e.preventDefault();
    const element = document.getElementById('servicios');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (onNavigate) {
      onNavigate('/#servicios');
    }
  };

  const handleNavigateSpecialOrder = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate('/pedido-especial');
    } else {
      window.history.pushState({}, '', '/pedido-especial');
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section className="pt-24 sm:pt-28 md:pt-32 pb-14 md:pb-20 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Main Hero Body: Immediate Above-the-Fold Focal Anchor */}
      <div className="w-full flex flex-col-reverse md:flex-row items-center gap-8 md:gap-12">
        {/* Image Column */}
        <motion.div
          className="w-full md:w-1/2 flex justify-center md:justify-start"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="relative w-full max-w-sm sm:max-w-md md:max-w-none aspect-[4/4] md:aspect-square rounded-3xl overflow-hidden bg-transparent">
            <img
              src={(config as any).heroImageUrl || 'https://images.unsplash.com/photo-1603898037225-83606be13426?auto=format&fit=crop&q=80&w=1200'}
              alt="iPhones seminuevos certificados en Pixel Cero Costa Rica"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = 'https://images.unsplash.com/photo-1603898037225-83606be13426?auto=format&fit=crop&q=80&w=1200';
              }}
              className="w-full h-full object-contain"
            />
          </div>
        </motion.div>

        {/* Copy & Primary Action Column */}
        <motion.div
          className="w-full md:w-1/2 flex flex-col items-start text-left"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
        >
          <div className="inline-flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-apple-gray mb-4">
            <CostaRicaFlag className="w-[17px] h-[11px]" />
            <span>Tienda 100% costarricense</span>
            <span aria-hidden="true">&middot;</span>
            <span>Envíos a todo el país</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tighter text-apple-text mb-5 leading-[1.08] [text-wrap:balance]">
            iPhones seminuevos con respaldo real
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-apple-text/80 max-w-xl font-normal tracking-tight mb-7 leading-relaxed">
            Equipos originales, probados a fondo y 100% desbloqueados. Llévalo hoy con entrega inmediata o apártalo con un <strong className="font-semibold text-apple-text">25% de adelanto</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-7 w-full sm:w-auto">
            <motion.a
              href="#catalog"
              className="bg-black text-white px-7 sm:px-9 py-3.5 sm:py-4 rounded-full font-medium tracking-wide hover:bg-gray-900 transition-all text-sm sm:text-base shadow-[0_10px_30px_-10px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 inline-flex items-center justify-center gap-2 whitespace-nowrap flex-1 sm:flex-initial"
              whileTap={{ scale: 0.97 }}
            >
              <span>Ver disponibles</span>
              {availableCount > 0 && (
                <span className="text-white/75 text-xs sm:text-sm tabular-nums">({availableCount})</span>
              )}
            </motion.a>

            <motion.a
              href="#servicios"
              onClick={handleServiceScroll}
              className="bg-white text-apple-text hover:bg-gray-100 border border-black/10 px-6 py-3.5 sm:py-4 rounded-full font-medium text-sm sm:text-base transition-all inline-flex items-center justify-center gap-2 shadow-xs hover:border-black/20 whitespace-nowrap flex-1 sm:flex-initial"
              whileTap={{ scale: 0.97 }}
            >
              <BookmarkCheck size={17} className="text-emerald-600 shrink-0" />
              <span>Apartar 25%</span>
            </motion.a>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-apple-gray">Síguenos:</span>
            <SocialLinks config={config} variant="pills" />
          </div>
        </motion.div>
      </div>

      {/* Compact Immediate Trust Strip (Above Catalog for Instant Credibility) */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="mt-10 sm:mt-14 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="bg-white rounded-2xl px-4 py-3.5 border border-black/5 flex items-center gap-3">
          <ShieldCheck size={20} className="text-apple-blue shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-apple-text truncate">2 meses de garantía</p>
            <p className="text-[11px] sm:text-xs text-apple-gray truncate">Respaldo local directo</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl px-4 py-3.5 border border-black/5 flex items-center gap-3">
          <Truck size={20} className="text-apple-blue shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-apple-text truncate">Envíos a todo CR</p>
            <p className="text-[11px] sm:text-xs text-apple-gray truncate">Las 7 provincias</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl px-4 py-3.5 border border-black/5 flex items-center gap-3">
          <CreditCard size={20} className="text-apple-blue shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-apple-text truncate">SINPE y tarjetas</p>
            <p className="text-[11px] sm:text-xs text-apple-gray truncate">Pagos seguros en colones</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl px-4 py-3.5 border border-black/5 flex items-center gap-3">
          <BookmarkCheck size={20} className="text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-apple-text truncate">Aparta con 25%</p>
            <p className="text-[11px] sm:text-xs text-apple-gray truncate">Hasta 45 días de plazo</p>
          </div>
        </div>
      </motion.div>

      {/* Secondary Compact Special Order Import Bar (Below Hero so it never competes above the fold) */}
      <motion.div
        className="w-full mt-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <a
          href="/pedido-especial"
          onClick={handleNavigateSpecialOrder}
          className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white/90 hover:bg-white px-5 py-4 border border-black/5 hover:border-black/15 transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-apple-bg text-apple-text flex items-center justify-center shrink-0">
              <Plane size={17} strokeWidth={1.8} />
            </div>
            <p className="text-xs sm:text-sm text-apple-gray leading-snug">
              <strong className="font-semibold text-apple-text">¿Buscas un modelo o capacidad específica?</strong>{' '}
              Importamos cualquier producto Apple desde USA a pedido especial con garantía certificada.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-apple-blue group-hover:text-apple-blue-hover whitespace-nowrap shrink-0">
            <span>Cotizar pedido especial</span>
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </span>
        </a>
      </motion.div>
    </section>
  );
}
