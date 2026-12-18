import React, { useState, useContext } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { ConfigContext } from '../App';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    question: '¿Los iPhones son 100% originales y libres para cualquier operadora?',
    answer:
      'Sí. Todos nuestros equipos son Apple 100% originales, revisados punto por punto (Face ID, cámaras, pantalla, micrófonos, conectividad y batería) y completamente desbloqueados para funcionar con Kolbi, Liberty, Claro o eSIM en Costa Rica y en el extranjero.',
  },
  {
    question: '¿Cómo funciona la garantía de 2 meses y las devoluciones en 14 días?',
    answer:
      'Cada dispositivo cuenta con 2 meses de garantía local directa con Pixel Cero en Costa Rica ante defectos de fábrica o funcionamiento interno, además de 14 días de devolución si el equipo no cumple lo prometido. Recibes comprobante oficial con el detalle de tu compra.',
  },
  {
    question: '¿Hacen envíos a todo Costa Rica?',
    answer:
      'Sí, realizamos envíos seguros a las 7 provincias de Costa Rica y entregas coordinadas en la GAM. Al escribirnos por WhatsApp te indicamos las opciones disponibles y tiempos estimados según tu ubicación exacta.',
  },
  {
    question: '¿Qué métodos de pago aceptan?',
    answer:
      'Aceptamos SINPE Móvil, transferencias bancarias locales, tarjetas de débito/crédito y Apple Pay. Todos los precios se muestran de forma transparente en colones costarricenses.',
  },
  {
    question: '¿Cómo funciona el sistema de apartados con el 25%?',
    answer:
      'En cualquier equipo disponible en inventario inmediato puedes congelar el precio y reservar la unidad con un 25% de adelanto. Luego cuentas con hasta 45 días naturales para cancelar el saldo restante a tu ritmo y coordinar la entrega.',
  },
  {
    question: '¿Reciben iPhones usados como parte de pago?',
    answer:
      'Actualmente no recibimos equipos usados como parte de pago. Trabajamos únicamente con canales verificados para garantizar la procedencia, el historial técnico y la garantía local de 2 meses en cada equipo que entregamos.',
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const config = useContext(ConfigContext);
  const cleanPhone = config.whatsappNumber.replace(/[^0-9]/g, '');

  const handleAskQuestion = () => {
    const message = encodeURIComponent(
      `Hola ${config.storeName}, tengo una consulta rápida antes de comprar un iPhone.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  return (
    <section id="faq" className="py-20 sm:py-24 px-4 sm:px-6 bg-apple-bg">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-xs font-medium text-apple-gray mb-2.5">
            Compra informada <span aria-hidden="true">&middot;</span> Transparencia total
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-apple-text [text-wrap:balance]">
            Preguntas frecuentes
          </h2>
          <p className="text-base text-apple-gray mt-3 max-w-xl mx-auto">
            Resolvemos las dudas más comunes sobre envíos a todo Costa Rica, garantía, pagos y apartados.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 sm:px-8 py-5 sm:py-6 text-left flex items-center justify-between gap-4 hover:bg-apple-bg/40 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-apple-text leading-snug">
                    {item.question}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`text-apple-gray shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-apple-blue' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 sm:px-8 pb-6 text-sm sm:text-[15px] text-apple-gray leading-relaxed">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-apple-gray mb-3">
            ¿Tienes otra duda puntual sobre algún modelo o envío?
          </p>
          <button
            type="button"
            onClick={handleAskQuestion}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-gray-50 border border-black/10 text-sm font-medium text-apple-text transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <MessageCircle size={16} className="text-emerald-600" />
            <span>Escríbenos por WhatsApp</span>
          </button>
        </div>
      </div>
    </section>
  );
}
