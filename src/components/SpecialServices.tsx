import React, { useContext } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { ConfigContext } from '../App';

interface SpecialServicesProps {
  onNavigate?: (route: string) => void;
}

const LAYAWAY_DETAILS = [
  {
    title: 'Stock físico asegurado',
    description:
      'Disponible únicamente para equipos verificados en inventario físico para entrega inmediata.',
  },
  {
    title: '35% de adelanto',
    description:
      'Apartá y congelá el precio del equipo con un 35% del valor total.',
  },
  {
    title: 'Hasta 45 días naturales',
    description:
      'Contás con hasta 45 días para cancelar el saldo restante a tu ritmo y coordinar la entrega.',
  },
  {
    title: '3 meses de garantía local',
    description:
      'Recibo oficial a tu nombre y garantía activa desde el momento de la entrega.',
  },
];

export default function SpecialServices({ onNavigate }: SpecialServicesProps) {
  const config = useContext(ConfigContext);
  const cleanPhone = config.whatsappNumber.replace(/[^0-9]/g, '');

  const handleLayawayWhatsApp = () => {
    const message = encodeURIComponent(
      `Hola ${config.storeName}, me gustaría apartar un equipo del inventario de entrega inmediata con el 35% de adelanto. ¿Me podrían compartir los detalles?`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  const handleLinkClick = (e: React.MouseEvent, route: string) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(route);
    } else {
      window.history.pushState({}, '', route);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section id="servicios" className="py-20 md:py-28 px-6 bg-white border-t border-black/5">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left editorial column */}
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-xs font-medium text-apple-gray mb-3">
              Solo inventario de entrega inmediata
            </p>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-apple-text mb-4 [text-wrap:balance]">
              Sistema de apartados
            </h2>
            <p className="text-base text-apple-gray leading-relaxed mb-8 max-w-md">
              Asegurá tu equipo hoy mismo con un 35% de adelanto, congelá el precio y retiralo cuando completés el saldo.
            </p>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center lg:items-start xl:items-center gap-4">
              <button
                type="button"
                onClick={handleLayawayWhatsApp}
                className="bg-apple-text hover:bg-black text-white active:scale-[0.98] px-7 py-3.5 rounded-full text-sm font-medium transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                <span>Apartar por WhatsApp</span>
              </button>

              <a
                href="/terminos-apartado"
                onClick={(e) => handleLinkClick(e, '/terminos-apartado')}
                className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-apple-text hover:text-apple-blue transition-colors group py-2 underline decoration-black/20 underline-offset-4 hover:decoration-apple-blue whitespace-nowrap"
              >
                <span>Ver términos</span>
                <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
          </motion.div>

          {/* Right unboxed hairline grid */}
          <motion.dl
            className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            {LAYAWAY_DETAILS.map((item) => (
              <div key={item.title} className="border-t border-black/10 pt-5">
                <dt className="text-base font-semibold tracking-tight text-apple-text mb-1.5">
                  {item.title}
                </dt>
                <dd className="text-sm text-apple-gray leading-relaxed">
                  {item.description}
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>
    </section>
  );
}
