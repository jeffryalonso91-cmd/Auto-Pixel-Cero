import { motion } from 'motion/react';
import { CostaRicaFlag } from './CostaRicaAccent';

const trustFeatures = [
  {
    title: '3 meses de garantía',
    description:
      'Cada dispositivo es probado a fondo y respaldado con garantía local directa en Costa Rica.',
  },
  {
    title: 'SINPE Móvil y tarjetas',
    description:
      'Pagá de forma segura con SINPE Móvil, transferencia bancaria, tarjetas o Apple Pay al entregar.',
  },
  {
    title: 'Devoluciones en 14 días',
    description:
      '¿No estás completamente satisfecho? Devolvé tu equipo dentro de los primeros 14 días.',
  },
];

export default function Trust() {
  return (
    <section className="bg-white py-20 md:py-28 px-6">
      <div className="max-w-7xl mx-auto">
        <motion.div
          className="max-w-2xl mb-14 md:mb-16"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="inline-flex items-center gap-2 text-xs font-medium text-apple-gray mb-3">
            <CostaRicaFlag className="w-[17px] h-[11px]" decorative={false} />
            <span>Costa Rica</span>
            <span aria-hidden="true">&middot;</span>
            <span>Respaldo local directo</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-apple-text mb-3 [text-wrap:balance]">
            Tienda 100% costarricense
          </h2>
          <p className="text-base text-apple-gray leading-relaxed">
            Comprá con confianza desde cualquier provincia, con envíos a todo el país y precios transparentes en colones.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
          {trustFeatures.map((feature, index) => (
            <motion.div
              key={feature.title}
              className="border-t border-black/10 pt-6"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
            >
              <h3 className="text-lg font-semibold tracking-tight text-apple-text mb-2">
                {feature.title}
              </h3>
              <p className="text-sm sm:text-[15px] text-apple-gray leading-relaxed max-w-sm">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
