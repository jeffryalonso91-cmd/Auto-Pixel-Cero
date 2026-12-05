import React from 'react';

interface CostaRicaStripeProps {
  className?: string;
}

/**
 * Línea tricolor de Costa Rica en proporción oficial 1:1:2:1:1
 * (Azul #002B7F · Blanco #FFFFFF · Rojo #CE1126 · Blanco #FFFFFF · Azul #002B7F)
 */
export function CostaRicaStripe({ className = 'w-full h-[3px]' }: CostaRicaStripeProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex overflow-hidden ${className}`}
    >
      <span className="h-full bg-[#002B7F]" style={{ width: '16.6667%' }} />
      <span className="h-full bg-[#F8FAFC]" style={{ width: '16.6667%' }} />
      <span className="h-full bg-[#CE1126]" style={{ width: '33.3333%' }} />
      <span className="h-full bg-[#F8FAFC]" style={{ width: '16.6667%' }} />
      <span className="h-full bg-[#002B7F]" style={{ width: '16.6666%' }} />
    </div>
  );
}

interface CostaRicaFlagProps {
  className?: string;
  decorative?: boolean;
}

/**
 * Emblema nítido de la bandera de Costa Rica (franjas horizontales 1:1:2:1:1).
 * Evita inconsistencias de emojis en Windows/Android y mantiene estética minimalista.
 */
export function CostaRicaFlag({
  className = 'w-[18px] h-[12px]',
  decorative = true,
}: CostaRicaFlagProps) {
  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : 'Bandera de Costa Rica'}
      className={`inline-flex flex-col rounded-[2.5px] overflow-hidden ring-1 ring-black/10 shadow-[0_1px_2px_rgba(0,0,0,0.06)] shrink-0 ${className}`}
    >
      <span className="w-full bg-[#002B7F]" style={{ height: '16.6667%' }} />
      <span className="w-full bg-white" style={{ height: '16.6667%' }} />
      <span className="w-full bg-[#CE1126]" style={{ height: '33.3333%' }} />
      <span className="w-full bg-white" style={{ height: '16.6667%' }} />
      <span className="w-full bg-[#002B7F]" style={{ height: '16.6666%' }} />
    </span>
  );
}
