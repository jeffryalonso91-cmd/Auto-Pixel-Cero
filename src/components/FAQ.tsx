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
      'Sí. Todos nuestros equipos son Apple 100% originales, revisados punto por punto (Face ID, cámaras, pantalla, micrófonos, conectividad y batería) y completamente desbloqueados para funcionar con Kölbi, Liberty, Claro o eSIM en Costa Rica y en el extranjero.',
  },
  {
    question: '¿Cómo funciona la garantía de 3 meses y las devoluciones en 14 días?',
    answer:
      'Cada dispositivo cuenta con 3 meses de garantía local directa con Pixel Cero en Costa Rica ante defectos de fábrica o funcionamiento interno, además de 14 días de devolución si el equipo no cumple lo prometido. Recibes comprobante oficial con el detalle de tu compra.',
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
    question: '¿Cómo funciona el sistema de apartados con el 35%?',
    answer:
      'En cualquier equipo disponible en inventario inmediato puedes congelar el precio y reservar la unidad con un 35% de adelanto del valor total. Luego cuentas con hasta 45 días naturales para cancelar el saldo restante a tu ritmo y coordinar la entrega.',
  },
  {
    question: '¿Reciben iPhones usados como parte de pago?',
    answer:
      'Actualmente no recibimos equipos usados como parte de pago. Trabajamos únicamente con canales verificados para garantizar la procedencia, el historial técnico y la garantía local de 3 meses en cada equipo que entregamos.',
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
    <section id="faq" className="py-20 sm:py-28 px-4 sm:px-6 bg-apple-bg">
      <div className="max-w-3xl mx-auto">
        <div className="mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-apple-text [text-wrap:balance]">
            Preguntas frecuentes
          </h2>
          <p className="text-base text-apple-gray mt-2.5">
            Todo lo que necesitás saber sobre garantía, envíos, pagos y apartados.
          </p>
        </div>

        <div className="border-y border-black/10 divide-y divide-black/10">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full py-5 sm:py-6 text-left flex items-center justify-between gap-4 hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-medium text-apple-text leading-snug">
                    {item.question}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`text-apple-gray shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-apple-text' : ''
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
                      <p className="pb-6 pr-8 text-sm sm:text-[15px] text-apple-gray leading-relaxed">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-apple-gray">
            ¿Tenés otra duda sobre algún modelo o envío?
          </p>
          <button
            type="button"
            onClick={handleAskQuestion}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-gray-50 border border-black/10 text-sm font-medium text-apple-text transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <MessageCircle size={15} className="text-apple-text/75" />
            <span>Escribinos por WhatsApp</span>
          </button>
        </div>
      </div>
    </section>
  );
}
