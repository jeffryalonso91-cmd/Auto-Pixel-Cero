import React, { useState, useContext, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Truck, BookmarkCheck, Smartphone, Plane, ArrowUpRight } from 'lucide-react';
import { ConfigContext } from '../App';

interface FloatingWhatsAppProps {
  onNavigate?: (route: string) => void;
}

export default function FloatingWhatsApp({ onNavigate }: FloatingWhatsAppProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const config = useContext(ConfigContext);
  const cleanPhone = config.whatsappNumber.replace(/[^0-9]/g, '');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [open]);

  const openWhatsApp = (text: string) => {
    setOpen(false);
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSpecialOrder = () => {
    setOpen(false);
    if (onNavigate) {
      onNavigate('/pedido-especial');
    } else {
      window.history.pushState({}, '', '/pedido-especial');
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div ref={containerRef} className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3 w-[290px] sm:w-[320px] bg-white rounded-3xl shadow-2xl border border-black/10 overflow-hidden"
          >
            <div className="px-5 py-4 bg-apple-text text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold leading-tight">
                  Asesoría {config.storeName}
                </p>
                <p className="text-xs text-white/70 mt-0.5">
                  Atención directa por WhatsApp
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar asesoría rápida"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3 space-y-1.5">
              <button
                type="button"
                onClick={() =>
                  openWhatsApp(
                    `Hola ${config.storeName}, me gustaría recibir asesoría para elegir el mejor iPhone según mi presupuesto.`
                  )
                }
                className="w-full text-left px-3.5 py-3 rounded-2xl hover:bg-apple-bg transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Smartphone size={16} className="text-apple-text/70 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-apple-text truncate">
                      Ayuda para elegir iPhone
                    </p>
                    <p className="text-[11px] text-apple-gray truncate">
                      Recomendación según tu presupuesto
                    </p>
                  </div>
                </div>
                <ArrowUpRight size={15} className="text-apple-gray shrink-0" />
              </button>

              <button
                type="button"
                onClick={() =>
                  openWhatsApp(
                    `Hola ${config.storeName}, quiero consultar cómo coordinar un envío a mi provincia en Costa Rica.`
                  )
                }
                className="w-full text-left px-3.5 py-3 rounded-2xl hover:bg-apple-bg transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Truck size={16} className="text-apple-text/70 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-apple-text truncate">
                      Envíos a todo Costa Rica
                    </p>
                    <p className="text-[11px] text-apple-gray truncate">
                      Consulta tiempos y entrega en tu zona
                    </p>
                  </div>
                </div>
                <ArrowUpRight size={15} className="text-apple-gray shrink-0" />
              </button>

              <button
                type="button"
                onClick={() =>
                  openWhatsApp(
                    `Hola ${config.storeName}, quiero información para apartar un iPhone disponible con el 35% de adelanto.`
                  )
                }
                className="w-full text-left px-3.5 py-3 rounded-2xl hover:bg-apple-bg transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BookmarkCheck size={16} className="text-apple-text/70 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-apple-text truncate">
                      Apartar con 35%
                    </p>
                    <p className="text-[11px] text-apple-gray truncate">
                      Hasta 45 días para cancelar saldo
                    </p>
                  </div>
                </div>
                <ArrowUpRight size={15} className="text-apple-gray shrink-0" />
              </button>

              <div className="pt-1.5 mt-1.5 border-t border-black/5">
                <button
                  type="button"
                  onClick={handleSpecialOrder}
                  className="w-full text-left px-3.5 py-2.5 rounded-2xl hover:bg-apple-bg transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Plane size={16} className="text-apple-gray shrink-0" />
                    <span className="text-xs font-medium text-apple-gray hover:text-apple-text truncate">
                      Cotizar importación desde USA
                    </span>
                  </div>
                  <ArrowUpRight size={14} className="text-apple-gray shrink-0" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Cerrar asesoría por WhatsApp' : 'Abrir asesoría rápida por WhatsApp'}
        className="h-13 sm:h-14 px-4 sm:px-5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white shadow-[0_12px_32px_-6px_rgba(22,163,74,0.55)] transition-all active:scale-95 flex items-center gap-2.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-400"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
        <span className="text-sm font-semibold whitespace-nowrap hidden sm:inline">Asesoría</span>
      </button>
    </div>
  );
}
