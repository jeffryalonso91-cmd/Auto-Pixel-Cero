import React, { useState, useEffect } from 'react';
import { Camera, Flashlight, ImageOff, Lock, Wifi } from 'lucide-react';
import { WallpaperCategory } from '../wallpapers';

export type MockupCutout = 'dynamic-island' | 'notch';

interface IPhoneMockupProps {
  imageUrl?: string;
  title?: string;
  category: WallpaperCategory;
  cutoutOverride?: MockupCutout;
  showLockScreen?: boolean;
  size?: 'mini' | 'card' | 'preview';
  className?: string;
}

function formatCostaRicaLockTime(now: Date): { time: string; date: string } {
  try {
    const timeFormatter = new Intl.DateTimeFormat('es-CR', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: false,
    });
    const dateFormatter = new Intl.DateTimeFormat('es-CR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    const rawDate = dateFormatter.format(now);
    const capitalizedDate = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);
    return {
      time: timeFormatter.format(now),
      date: capitalizedDate,
    };
  } catch {
    return {
      time: '9:41',
      date: 'Jueves, 17 de diciembre',
    };
  }
}

export default function IPhoneMockup({
  imageUrl,
  title = 'Fondo para iPhone',
  category,
  cutoutOverride,
  showLockScreen = false,
  size = 'card',
  className = '',
}: IPhoneMockupProps) {
  const [imgError, setImgError] = useState(false);
  const [clock, setClock] = useState(() => formatCostaRicaLockTime(new Date()));

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  useEffect(() => {
    if (!showLockScreen) return;
    setClock(formatCostaRicaLockTime(new Date()));
    const timer = window.setInterval(() => {
      setClock(formatCostaRicaLockTime(new Date()));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [showLockScreen]);

  const effectiveCutout: MockupCutout =
    cutoutOverride || (category === 'notch' ? 'notch' : 'dynamic-island');

  const isPreview = size === 'preview';
  const isMini = size === 'mini';

  const outerRadius = isPreview
    ? 'rounded-[46px] p-[9px]'
    : isMini
      ? 'rounded-[24px] p-[4px]'
      : 'rounded-[32px] sm:rounded-[36px] p-[6px] sm:p-[7px]';

  const screenRadius = isPreview
    ? 'rounded-[37px]'
    : isMini
      ? 'rounded-[20px]'
      : 'rounded-[26px] sm:rounded-[29px]';

  return (
    <div
      className={`relative aspect-[9/19.5] bg-[#141416] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.35)] ring-1 ring-black/20 select-none ${outerRadius} ${className}`}
    >
      {/* Subtle metallic titanium outer rim sheen */}
      <div
        className={`pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15 ${
          isPreview ? 'rounded-[46px]' : isMini ? 'rounded-[24px]' : 'rounded-[32px] sm:rounded-[36px]'
        }`}
        aria-hidden="true"
      />

      {/* Screen Glass */}
      <div
        className={`relative w-full h-full overflow-hidden bg-[#0a0a0c] ${screenRadius}`}
      >
        {/* Wallpaper Image or Clean Fallback */}
        {imageUrl && !imgError ? (
          <img
            src={imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center block"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-950 flex flex-col items-center justify-center p-4 text-center">
            <ImageOff size={isMini ? 16 : 24} className="text-zinc-500 mb-2" />
            {!isMini && (
              <span className="text-xs text-zinc-400 font-medium line-clamp-2">
                {title || 'Vista previa del fondo'}
              </span>
            )}
          </div>
        )}

        {/* Measured top scrim when lock screen is visible for guaranteed contrast */}
        {showLockScreen && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-black/45 via-black/15 to-transparent"
            aria-hidden="true"
          />
        )}

        {/* Top Hardware Cutout: Dynamic Island vs Classic Notch */}
        {effectiveCutout === 'dynamic-island' ? (
          <div
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 bg-black flex items-center justify-end ${
              isPreview
                ? 'top-[11px] w-[96px] h-[27px] rounded-full px-2.5 ring-1 ring-white/10'
                : isMini
                  ? 'top-[6px] w-[32%] h-[9px] rounded-full px-1'
                  : 'top-[8px] sm:top-[9px] w-[31%] h-[15px] sm:h-[17px] rounded-full px-1.5 ring-1 ring-white/5'
            }`}
            aria-hidden="true"
          >
            <span
              className={`rounded-full bg-[#0f172a] ring-1 ring-blue-300/25 ${
                isPreview ? 'w-2.5 h-2.5' : isMini ? 'w-1 h-1' : 'w-1.5 h-1.5'
              }`}
            />
          </div>
        ) : (
          <div
            className={`pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 bg-black flex items-center justify-center gap-1.5 ${
              isPreview
                ? 'w-[126px] h-[26px] rounded-b-[16px]'
                : isMini
                  ? 'w-[44%] h-[10px] rounded-b-[7px]'
                  : 'w-[42%] h-[15px] sm:h-[17px] rounded-b-[11px]'
            }`}
            aria-hidden="true"
          >
            <span
              className={`rounded-full bg-zinc-800 ${
                isPreview ? 'w-10 h-1' : isMini ? 'w-4 h-[2px]' : 'w-6 h-[2.5px]'
              }`}
            />
            <span
              className={`rounded-full bg-[#0f172a] ring-1 ring-blue-300/25 ${
                isPreview ? 'w-2 h-2' : isMini ? 'w-1 h-1' : 'w-1.5 h-1.5'
              }`}
            />
          </div>
        )}

        {/* iOS Status Bar (preview mode) */}
        {isPreview && showLockScreen && (
          <div
            className="pointer-events-none absolute inset-x-0 top-[14px] px-5 z-10 flex items-center justify-between text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
            aria-hidden="true"
          >
            <span className="text-[11px] font-semibold tracking-tight tabular-nums">
              {clock.time}
            </span>
            <div className="flex items-center gap-1.5">
              <div className="flex items-end gap-[1.5px] h-[9px]">
                <span className="w-[2px] h-[4px] bg-white rounded-full" />
                <span className="w-[2px] h-[6px] bg-white rounded-full" />
                <span className="w-[2px] h-[7.5px] bg-white rounded-full" />
                <span className="w-[2px] h-[9px] bg-white rounded-full" />
              </div>
              <Wifi size={11} strokeWidth={2.4} />
              <div className="w-[18px] h-[9px] rounded-[3px] border border-white/80 p-[1.5px] flex items-center">
                <div className="w-full h-full bg-white rounded-[1px]" />
              </div>
            </div>
          </div>
        )}

        {/* Authentic iOS Lock Screen Clock & Date */}
        {showLockScreen && (
          <div
            className={`pointer-events-none absolute inset-x-0 z-10 flex flex-col items-center text-white text-center px-3 ${
              isPreview ? 'top-[54px]' : 'top-[28px]'
            }`}
            aria-hidden="true"
          >
            {isPreview && (
              <Lock
                size={13}
                strokeWidth={2.2}
                className="text-white/90 mb-1.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]"
              />
            )}
            <p
              className={`font-medium tracking-tight text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] ${
                isPreview ? 'text-[14px] leading-tight' : 'text-[9px] leading-tight'
              }`}
            >
              {clock.date}
            </p>
            <p
              className={`font-semibold tracking-[-0.03em] text-white tabular-nums leading-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] ${
                isPreview ? 'text-[66px] mt-0.5' : 'text-[30px] mt-0.5'
              }`}
            >
              {clock.time}
            </p>
          </div>
        )}

        {/* Bottom Lock Screen Quick Controls & Home Bar */}
        {showLockScreen && isPreview && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-[26px] px-7 z-10 flex items-center justify-between"
            aria-hidden="true"
          >
            <div className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/95">
              <Flashlight size={16} strokeWidth={1.8} />
            </div>
            <div className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/95">
              <Camera size={16} strokeWidth={1.8} />
            </div>
          </div>
        )}

        {/* Home Indicator */}
        {!isMini && (
          <div
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 rounded-full bg-white/85 ${
              isPreview ? 'bottom-[8px] w-[108px] h-[4px]' : 'bottom-[6px] w-[34%] h-[3px]'
            }`}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}
