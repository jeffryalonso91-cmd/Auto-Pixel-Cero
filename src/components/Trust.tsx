import { motion } from 'motion/react';
import { ShieldCheck, CreditCard, RefreshCcw } from 'lucide-react';
import { CostaRicaFlag, CostaRicaStripe } from './CostaRicaAccent';

const trustFeatures = [
  {
    icon: ShieldCheck,
    title: "2 Meses de Garantía",
    description: "Cada dispositivo es probado a fondo y respaldado con garantía local directa en Costa Rica para tu completa tranquilidad."
  },
  {
    icon: CreditCard,
    title: "SINPE Móvil y Tarjetas",
    description: "Pagá de forma segura con SINPE Móvil, transferencias bancarias locales, tarjetas y Apple Pay al momento de la entrega."
  },
  {
    icon: RefreshCcw,
    title: "Devoluciones en 14 Días",
    description: "¿No estás completamente satisfecho? Devuelve tu dispositivo dentro de 14 días para un reembolso."
  }
];

export default function Trust() {
  return (
    <section className="bg-white py-28 md:py-32 px-6">
      <div className="max-w-7xl mx-auto">
        <motion.div
          className="flex flex-col items-center text-center max-w-2xl mx-auto mb-16 md:mb-20"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <CostaRicaStripe className="w-14 h-[3px] rounded-full mb-5 ring-1 ring-black/5" />
          <div className="inline-flex items-center gap-2 text-xs font-medium text-apple-gray mb-3">
            <CostaRicaFlag className="w-[18px] h-[12px]" decorative={false} />
            <span>Costa Rica</span>
            <span aria-hidden="true">&middot;</span>
            <span>Respaldo local y atención directa</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-apple-text mb-3 text-balance">
            Tienda 100% costarricense
          </h2>
          <p className="text-base text-apple-gray leading-relaxed">
            Comprá con total confianza desde cualquier provincia del país, con envíos a todo Costa Rica, precios transparentes en colones y facilidades de pago locales.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
          {trustFeatures.map((feature, index) => (
            <motion.div 
              key={index}
              className="flex flex-col items-center text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="w-16 h-16 bg-apple-bg rounded-full flex items-center justify-center mb-6 text-apple-text">
                <feature.icon size={28} strokeWidth={1.5} />
              </div>
              <h3 className="text-xl font-semibold tracking-tight mb-3">{feature.title}</h3>
              <p className="text-apple-gray leading-relaxed max-w-sm">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
