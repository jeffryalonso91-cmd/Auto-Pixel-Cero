import { motion } from 'motion/react';
import React, { useContext } from 'react';
import { ConfigContext } from '../App';
import { ArrowRight } from 'lucide-react';
import { CostaRicaFlag } from './CostaRicaAccent';
import SocialLinks from './SocialIcons';

interface HeroProps {
  onNavigate?: (route: string) => void;
  availableCount?: number;
}

const TRUST_ITEMS = [
  { label: '3 meses de garantía', detail: 'Respaldo local directo' },
  { label: 'Envíos a todo CR', detail: 'Las 7 provincias' },
  { label: 'SINPE y tarjetas', detail: 'Pago en colones' },
  { label: 'Apartado 35%', detail: 'Hasta 45 días' },
];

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
    <section className="pt-24 sm:pt-28 md:pt-32 pb-12 md:pb-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Main Hero Body: Immediate Above-the-Fold Focal Anchor */}
      <div className="w-full flex flex-col-reverse md:flex-row items-center gap-8 md:gap-12">
        {/* Image Column */}
        <motion.div
          className="w-full md:w-1/2 flex justify-center md:justify-start"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="relative w-full max-w-sm sm:max-w-md md:max-w-none aspect-[4/4] md:aspect-square rounded-2xl overflow-hidden bg-transparent">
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
            Equipos originales, probados a fondo y 100% desbloqueados. Llévalo hoy con entrega inmediata o apártalo con un <strong className="font-semibold text-apple-text">35% de adelanto</strong>.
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
              className="bg-white text-apple-text hover:bg-gray-100 border border-black/10 px-6 py-3.5 sm:py-4 rounded-full font-medium text-sm sm:text-base transition-all inline-flex items-center justify-center gap-2 hover:border-black/20 whitespace-nowrap flex-1 sm:flex-initial"
              whileTap={{ scale: 0.97 }}
            >
              <span>Apartar 35%</span>
            </motion.a>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-apple-gray">Síguenos:</span>
            <SocialLinks config={config} variant="pills" />
          </div>
        </motion.div>
      </div>

      {/* Unboxed Editorial Trust Band (hairlines + pure typography, zero icon cards) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.14 }}
        className="mt-10 sm:mt-14 border-y border-black/10 py-6 sm:py-7"
      >
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5 lg:gap-y-0 lg:divide-x lg:divide-black/10">
          {TRUST_ITEMS.map((item, idx) => (
            <div
              key={item.label}
              className={`${idx > 0 ? 'lg:pl-7' : ''} flex flex-col`}
            >
              <dt className="text-sm sm:text-[15px] font-semibold tracking-tight text-apple-text leading-snug">
                {item.label}
              </dt>
              <dd className="text-xs sm:text-[13px] text-apple-gray mt-0.5 leading-snug">
                {item.detail}
              </dd>
            </div>
          ))}
        </dl>
      </motion.div>

      {/* Quiet Editorial Special Order Line (no card box, no icon square) */}
      <motion.div
        className="w-full"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.18 }}
      >
        <a
          href="/pedido-especial"
          onClick={handleNavigateSpecialOrder}
          className="group py-5 border-b border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-6"
        >
          <p className="text-[13px] sm:text-sm text-apple-gray leading-relaxed max-w-2xl">
            <span className="font-semibold text-apple-text">¿Buscás un modelo o capacidad específica?</span>{' '}
            Importamos cualquier producto Apple desde USA a pedido especial con garantía certificada.
          </p>
          <span className="inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-medium text-apple-text group-hover:text-apple-blue transition-colors whitespace-nowrap shrink-0 underline decoration-black/20 underline-offset-4 group-hover:decoration-apple-blue">
            <span>Cotizar pedido especial</span>
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </a>
      </motion.div>
    </section>
  );
}
