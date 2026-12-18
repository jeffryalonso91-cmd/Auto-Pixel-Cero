import { motion, AnimatePresence, useInView } from 'motion/react';
import { useContext } from 'react';
import { ConfigContext } from '../App';
import { type Product, formatPrice, sortProducts } from '../data';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronDown,
  Heart,
  BookmarkCheck,
  ArrowUpDown,
  Plane,
} from 'lucide-react';
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';

const FAVORITES_STORAGE_KEY = 'pixelcero_favorite_products';

const getLayawayAmount = (price: number): number => {
  return Math.round(price * 0.25);
};

function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

function Lightbox({
  product,
  images,
  currencySymbol,
  onBuy,
  onLayaway,
  onClose,
}: {
  product: Product;
  images: string[];
  currencySymbol: string;
  onBuy: (product: Product) => void;
  onLayaway: (product: Product) => void;
  onClose: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const touchEndY = useRef<number | null>(null);
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartScale = useRef<number>(1);
  const dragStart = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasMoved = useRef<boolean>(false);
  const lastTapTime = useRef<number>(0);
  const isMouseDown = useRef<boolean>(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const isSold = product.status === 'Vendido';
  const deposit = getLayawayAmount(product.price);

  const resetZoom = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const next = useCallback(
    (e?: React.MouseEvent | React.TouchEvent) => {
      if (e && 'stopPropagation' in e) e.stopPropagation();
      resetZoom();
      setCurrentIndex((prev) => (prev + 1) % images.length);
    },
    [images.length, resetZoom]
  );

  const prev = useCallback(
    (e?: React.MouseEvent | React.TouchEvent) => {
      if (e && 'stopPropagation' in e) e.stopPropagation();
      resetZoom();
      setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    },
    [images.length, resetZoom]
  );

  const handleZoomIn = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setScale((s) => Math.min(4, Math.round((s + 0.5) * 10) / 10));
  };

  const handleZoomOut = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setScale((s) => {
      const nextScale = Math.max(1, Math.round((s - 0.5) * 10) / 10);
      if (nextScale === 1) setPosition({ x: 0, y: 0 });
      return nextScale;
    });
  };

  const handleToggleZoom = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (scale > 1) {
      resetZoom();
    } else {
      setScale(2.5);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (scale > 1) {
          resetZoom();
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight' && scale === 1) {
        next();
      } else if (e.key === 'ArrowLeft' && scale === 1) {
        prev();
      } else if (e.key === '+' || e.key === '=') {
        setScale((s) => Math.min(4, Math.round((s + 0.5) * 10) / 10));
      } else if (e.key === '-') {
        setScale((s) => {
          const nextVal = Math.max(1, Math.round((s - 0.5) * 10) / 10);
          if (nextVal === 1) setPosition({ x: 0, y: 0 });
          return nextVal;
        });
      } else if (e.key === '0') {
        resetZoom();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [scale, next, prev, onClose, resetZoom]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStartDist.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pinchStartScale.current = scale;
      return;
    }

    if (e.touches.length === 1) {
      const clientX = e.touches[0].clientX;
      const clientY = e.touches[0].clientY;
      touchStartX.current = clientX;
      touchStartY.current = clientY;
      touchEndX.current = clientX;
      touchEndY.current = clientY;
      hasMoved.current = false;
      dragStart.current = {
        x: clientX - position.x,
        y: clientY - position.y,
      };
      if (scale > 1) {
        setIsDragging(true);
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDist.current !== null) {
      const currentDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = currentDist / pinchStartDist.current;
      const newScale = Math.min(4, Math.max(1, Math.round(pinchStartScale.current * ratio * 10) / 10));
      setScale(newScale);
      if (newScale === 1) {
        setPosition({ x: 0, y: 0 });
      }
      return;
    }

    if (e.touches.length === 1) {
      const clientX = e.touches[0].clientX;
      const clientY = e.touches[0].clientY;
      touchEndX.current = clientX;
      touchEndY.current = clientY;

      if (scale > 1) {
        hasMoved.current = true;
        const newX = clientX - dragStart.current.x;
        const newY = clientY - dragStart.current.y;
        const maxPanX = (window.innerWidth * (scale - 1)) / 1.8 + 80;
        const maxPanY = (window.innerHeight * (scale - 1)) / 1.8 + 80;
        setPosition({
          x: Math.max(-maxPanX, Math.min(maxPanX, newX)),
          y: Math.max(-maxPanY, Math.min(maxPanY, newY)),
        });
      }
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);

    if (pinchStartDist.current !== null) {
      pinchStartDist.current = null;
      return;
    }

    const now = Date.now();
    if (!hasMoved.current && now - lastTapTime.current < 320) {
      lastTapTime.current = 0;
      if (scale > 1) {
        resetZoom();
      } else {
        setScale(2.5);
      }
      return;
    }
    lastTapTime.current = now;

    if (scale === 1 && touchStartX.current !== null && touchEndX.current !== null) {
      const diffX = touchStartX.current - touchEndX.current;
      const diffY = (touchStartY.current || 0) - (touchEndY.current || 0);

      if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 0) {
          next();
        } else {
          prev();
        }
      }
    }

    touchStartX.current = null;
    touchEndX.current = null;
    touchStartY.current = null;
    touchEndY.current = null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale > 1) {
      e.preventDefault();
      isMouseDown.current = true;
      setIsDragging(true);
      hasMoved.current = false;
      dragStart.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isMouseDown.current && scale > 1) {
      hasMoved.current = true;
      const newX = e.clientX - dragStart.current.x;
      const newY = e.clientY - dragStart.current.y;
      const maxPanX = (window.innerWidth * (scale - 1)) / 1.8 + 80;
      const maxPanY = (window.innerHeight * (scale - 1)) / 1.8 + 80;
      setPosition({
        x: Math.max(-maxPanX, Math.min(maxPanX, newX)),
        y: Math.max(-maxPanY, Math.min(maxPanY, newY)),
      });
    }
  };

  const handleMouseUp = () => {
    isMouseDown.current = false;
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.3 : -0.3;
    setScale((s) => {
      const nextScale = Math.min(4, Math.max(1, Math.round((s + delta) * 10) / 10));
      if (nextScale === 1) setPosition({ x: 0, y: 0 });
      return nextScale;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between items-center select-none"
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      {/* Top Bar: Counter & Zoom Controls */}
      <div
        className="w-full p-4 sm:p-5 flex items-center justify-between z-30 bg-gradient-to-b from-black/80 to-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-white/85 font-medium text-sm sm:text-base tracking-wide pl-2 tabular-nums">
          {currentIndex + 1} / {images.length}
        </span>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={handleZoomOut}
            disabled={scale <= 1}
            className="text-white/80 hover:text-white disabled:opacity-30 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors active:scale-95 cursor-pointer"
            aria-label="Alejar"
            title="Alejar"
          >
            <ZoomOut size={18} />
          </button>
          <span className="text-white/90 text-xs sm:text-sm font-mono tabular-nums min-w-[3rem] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            disabled={scale >= 4}
            className="text-white/80 hover:text-white disabled:opacity-30 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors active:scale-95 cursor-pointer"
            aria-label="Acercar"
            title="Acercar"
          >
            <ZoomIn size={18} />
          </button>
          {scale > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                resetZoom();
              }}
              className="text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors active:scale-95 cursor-pointer"
              aria-label="Restablecer zoom"
              title="Restablecer zoom"
            >
              <RotateCcw size={17} />
            </button>
          )}
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors active:scale-95 ml-1 cursor-pointer"
            aria-label="Cerrar galería"
            title="Cerrar"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Navigation Arrows */}
      {images.length > 1 && scale === 1 && (
        <>
          <button
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 z-30 transition-all bg-black/45 hover:bg-black/75 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center active:scale-90 shadow-xl cursor-pointer"
            onClick={prev}
            aria-label="Foto anterior"
          >
            <ChevronLeft size={26} />
          </button>
          <button
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 z-30 transition-all bg-black/45 hover:bg-black/75 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center active:scale-90 shadow-xl cursor-pointer"
            onClick={next}
            aria-label="Siguiente foto"
          >
            <ChevronRight size={26} />
          </button>
        </>
      )}

      {/* Main Image Stage */}
      <div
        ref={imageContainerRef}
        className="relative w-full flex-1 flex flex-col items-center justify-center overflow-hidden px-3 py-2"
        onClick={() => {
          if (hasMoved.current) {
            hasMoved.current = false;
            return;
          }
          onClose();
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <motion.img
          key={currentIndex}
          src={images[currentIndex]}
          alt={`${product.model} — foto ${currentIndex + 1}`}
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={handleToggleZoom}
          style={{
            transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
            transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            cursor: scale === 1 ? 'zoom-in' : isDragging ? 'grabbing' : 'grab',
          }}
          onError={(e) => {
            const target = e.currentTarget;
            if (!target.src.includes('photo-1678652197831')) {
              target.src =
                'https://images.unsplash.com/photo-1678652197831-2d180705cd2c?auto=format&fit=crop&q=80&w=1200';
            }
          }}
          className="max-w-[94vw] max-h-[62vh] sm:max-h-[68vh] object-contain rounded-2xl shadow-2xl pointer-events-auto select-none"
        />

        {images.length > 1 && scale === 1 && (
          <div
            className="mt-4 flex justify-center gap-2 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {images.map((_, i) => (
              <button
                key={i}
                onClick={(e) => {
                  e.stopPropagation();
                  resetZoom();
                  setCurrentIndex(i);
                }}
                aria-label={`Ver foto ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  i === currentIndex ? 'bg-white w-6' : 'bg-white/30 hover:bg-white/60 w-2'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Direct Purchase & Layaway Action Bar inside Lightbox */}
      <div
        className="w-full bg-zinc-950/90 backdrop-blur-xl border-t border-white/10 px-4 sm:px-6 py-4 z-30"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h3 className="text-white font-semibold text-base sm:text-lg truncate">
                {product.model}
              </h3>
              <span className="text-white/65 text-xs sm:text-sm">
                {product.storage} &middot; Batería {product.battery}
              </span>
            </div>
            {!isSold ? (
              <p className="text-xs sm:text-sm text-white/80 mt-0.5 tabular-nums">
                <span className="font-semibold text-white">
                  {formatPrice(product.price, currencySymbol)}
                </span>{' '}
                <span className="text-white/45" aria-hidden="true">&middot;</span>{' '}
                <span className="text-emerald-400 font-medium">
                  Apártalo con {formatPrice(deposit, currencySymbol)} (25%)
                </span>
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-red-400 font-medium mt-0.5">
                Unidad vendida — consúltanos por unidades similares
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isSold ? (
              <button
                type="button"
                onClick={() => onBuy(product)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-apple-text hover:bg-gray-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <WhatsAppIcon size={16} />
                <span>Consultar similar</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onLayaway(product)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-emerald-600 text-white border border-white/15 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookmarkCheck size={15} />
                  <span>Apartar 25%</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBuy(product)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-apple-blue hover:bg-apple-blue-hover text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <WhatsAppIcon size={16} />
                  <span>Comprar ahora</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ProductCard({
  product,
  index,
  config,
  isFavorite,
  onToggleFavorite,
  onBuy,
  onLayaway,
  setActiveGalleryProduct,
}: {
  key?: React.Key;
  product: Product;
  index: number;
  config: any;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onBuy: (product: Product) => void;
  onLayaway: (product: Product) => void;
  setActiveGalleryProduct: (item: { product: Product; images: string[] }) => void;
}) {
  const [showComments, setShowComments] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(cardRef, { amount: 0.6 });

  const images = (
    product.images && product.images.length > 0
      ? product.images
      : (product as any).imageUrl
        ? [(product as any).imageUrl]
        : []
  ).filter((img): img is string => typeof img === 'string' && img.trim() !== '');
  const displayImages = images.slice(0, 3);
  const hasComments = Boolean(product.comments && product.comments.trim() !== '');
  const isSold = product.status === 'Vendido';
  const layawayDeposit = getLayawayAmount(product.price);

  return (
    <motion.div
      ref={cardRef}
      className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group border border-black/5"
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: (index % 3) * 0.06, ease: [0.16, 1, 0.3, 1] }}
    >
      <div
        className={`relative aspect-square bg-apple-bg overflow-hidden ${images.length > 0 ? 'cursor-pointer' : ''} p-6`}
        onClick={() => {
          if (images.length > 0) setActiveGalleryProduct({ product, images });
        }}
      >
        {/* Save to Favorites Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          aria-label={isFavorite ? `Quitar ${product.model} de favoritos` : `Guardar ${product.model} en favoritos`}
          title={isFavorite ? 'Guardado en favoritos' : 'Guardar en favoritos'}
          className={`absolute top-4 right-4 z-30 w-10 h-10 rounded-full backdrop-blur-md border transition-all flex items-center justify-center cursor-pointer active:scale-90 ${
            isFavorite
              ? 'bg-white text-red-500 border-red-100 shadow-sm'
              : 'bg-white/85 hover:bg-white text-apple-gray hover:text-red-500 border-black/5 shadow-xs'
          }`}
        >
          <Heart size={18} className={isFavorite ? 'fill-red-500 text-red-500' : ''} />
        </button>

        <div className="relative w-full h-full flex items-center justify-center">
          {displayImages.length === 0 ? (
            <div className="text-apple-gray/60 text-sm font-medium text-center px-4 select-none">
              Sin foto
            </div>
          ) : (
            displayImages.map((img, i) => {
              const baseTransforms = [
                'scale-95 translate-y-1',
                'scale-90 -rotate-6 -translate-x-4 translate-y-2 opacity-90',
                'scale-90 rotate-6 translate-x-4 translate-y-2 opacity-90',
              ];
              const hoverTransforms = [
                isInView
                  ? 'max-md:scale-100 max-md:translate-y-0 md:group-hover:scale-100 md:group-hover:translate-y-0'
                  : 'md:group-hover:scale-100 md:group-hover:translate-y-0',
                isInView
                  ? 'max-md:-rotate-12 max-md:-translate-x-8 max-md:translate-y-1 max-md:opacity-100 md:group-hover:-rotate-12 md:group-hover:-translate-x-8 md:group-hover:translate-y-1 md:group-hover:opacity-100'
                  : 'md:group-hover:-rotate-12 md:group-hover:-translate-x-8 md:group-hover:translate-y-1 md:group-hover:opacity-100',
                isInView
                  ? 'max-md:rotate-12 max-md:translate-x-8 max-md:translate-y-1 max-md:opacity-100 md:group-hover:rotate-12 md:group-hover:translate-x-8 md:group-hover:translate-y-1 md:group-hover:opacity-100'
                  : 'md:group-hover:rotate-12 md:group-hover:translate-x-8 md:group-hover:translate-y-1 md:group-hover:opacity-100',
              ];
              const zIndexes = [10, 5, 4];

              return (
                <div
                  key={i}
                  className={`absolute w-full h-full ${
                    displayImages.length > 1
                      ? 'rounded-2xl shadow-lg border border-black/5 overflow-hidden bg-white'
                      : ''
                  } transition-all duration-500 origin-center ${
                    displayImages.length > 1 ? `${baseTransforms[i]} ${hoverTransforms[i]}` : ''
                  }`}
                  style={{ zIndex: zIndexes[i] }}
                >
                  <img
                    src={img}
                    alt={`${product.model} - foto ${i + 1}`}
                    loading={index < 4 ? 'eager' : 'lazy'}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.includes('photo-1678652197831')) {
                        target.src =
                          'https://images.unsplash.com/photo-1678652197831-2d180705cd2c?auto=format&fit=crop&q=80&w=800';
                      }
                    }}
                    className={`w-full h-full transition-transform duration-700 ease-out object-cover ${
                      isSold ? 'opacity-80 grayscale-[20%]' : ''
                    }`}
                  />
                </div>
              );
            })
          )}
        </div>

        <div
          className={`absolute inset-0 transition-colors z-20 flex items-center justify-center pointer-events-none ${
            isSold
              ? ''
              : `bg-black/0 ${isInView ? 'max-md:bg-black/5 max-md:opacity-100' : ''} md:group-hover:bg-black/5 opacity-0 md:group-hover:opacity-100`
          }`}
        >
          {isSold ? (
            <div className="absolute inset-0 bg-white/20 backdrop-blur-[2px] flex items-center justify-center z-20">
              <div className="bg-red-600/95 backdrop-blur-md text-white font-bold tracking-[0.2em] uppercase py-3 px-8 transform -rotate-[15deg] text-xl sm:text-2xl shadow-xl rounded-xl border border-white/20">
                Vendido
              </div>
            </div>
          ) : images.length > 0 ? (
            <span className="bg-white/95 backdrop-blur-sm text-apple-text text-xs sm:text-sm font-medium px-4 py-2 rounded-full shadow-sm">
              Ver fotos ({images.length})
            </span>
          ) : null}
        </div>
      </div>

      <div className="p-6 sm:p-7 flex-grow flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-apple-text group-hover:text-apple-blue transition-colors">
            {product.model}
          </h3>
        </div>

        {/* Clean Unboxed Specs */}
        {hasComments ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((prev) => !prev);
            }}
            className="group/specs text-left mb-5 focus:outline-none cursor-pointer"
            title="Haz clic para ver detalles y observaciones"
          >
            <div className="inline-flex items-center gap-1.5 flex-wrap text-sm text-apple-gray group-hover/specs:text-apple-blue transition-colors">
              <span className="font-normal">
                {product.storage} &middot; {product.condition} &middot; Batería {product.battery}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-apple-blue">
                <span>{showComments ? 'Ocultar nota' : 'Ver nota'}</span>
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${showComments ? 'rotate-180' : ''}`}
                />
              </span>
            </div>
          </button>
        ) : (
          <p className="text-sm text-apple-gray mb-5 tracking-tight">
            {product.storage} &middot; {product.condition} &middot; Batería {product.battery}
          </p>
        )}

        {/* Expandable Notes */}
        <AnimatePresence>
          {hasComments && showComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden mb-5 -mt-2"
            >
              <div className="p-3.5 bg-gray-50/90 rounded-2xl border border-gray-100 text-xs text-apple-text leading-relaxed">
                <p className="whitespace-pre-line text-apple-text/90 font-normal">
                  {product.comments}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Price + 25% Layaway + High-Intent Actions */}
        <div className="mt-auto pt-4 border-t border-black/5">
          {isSold ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
                  Vendido
                </p>
                <p className="text-xs text-apple-gray mt-0.5">
                  ¿Buscas uno igual? Te conseguimos uno.
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBuy(product);
                }}
                className="bg-apple-bg text-apple-text hover:bg-green-600 hover:text-white px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <WhatsAppIcon size={15} />
                <span>Pedir similar</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-2xl font-semibold tracking-tight text-apple-text tabular-nums">
                    {formatPrice(product.price, config.currencySymbol)}
                  </div>
                  {product.price > 0 && (
                    <p className="text-xs sm:text-[13px] font-medium text-emerald-700 mt-0.5 tabular-nums">
                      Apártalo hoy con {formatPrice(layawayDeposit, config.currencySymbol)} (25%)
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-medium text-apple-gray whitespace-nowrap">
                  2 meses garantía
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onBuy(product);
                  }}
                  className="bg-apple-text hover:bg-black text-white px-4 py-3 rounded-full text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <WhatsAppIcon size={15} />
                  <span>Comprar</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onLayaway(product);
                  }}
                  className="bg-apple-bg hover:bg-emerald-600 text-apple-text hover:text-white px-4 py-3 rounded-full text-xs sm:text-sm font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <BookmarkCheck size={15} />
                  <span>Apartar 25%</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function Catalog({
  products,
  onNavigate,
}: {
  products: Product[];
  onNavigate?: (route: string) => void;
}) {
  const [activeGalleryProduct, setActiveGalleryProduct] = useState<{
    product: Product;
    images: string[];
  } | null>(null);
  const [filter, setFilter] = useState<'available' | 'all' | 'favorites' | 'sold'>('available');
  const [sortBy, setSortBy] = useState<'recent' | 'price-asc' | 'price-desc'>('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const config = useContext(ConfigContext);

  // Sanitize saved favorite IDs against live products so removed items never leave stale counts
  const validFavoriteSet = useMemo(() => {
    const productIds = new Set(products.map((p) => p.id));
    return new Set(favoriteIds.filter((id) => productIds.has(id)));
  }, [favoriteIds, products]);

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  const counts = useMemo(() => {
    let available = 0;
    let sold = 0;
    for (const p of products) {
      if (p.status === 'Vendido') sold += 1;
      else available += 1;
    }
    return {
      available,
      sold,
      all: products.length,
      favorites: validFavoriteSet.size,
    };
  }, [products, validFavoriteSet]);

  // If store temporarily has 0 available items, gracefully switch initial view to 'all'
  useEffect(() => {
    if (filter === 'available' && counts.available === 0 && counts.all > 0) {
      setFilter('all');
    }
  }, [counts.available, counts.all, filter]);

  const cleanPhone = config.whatsappNumber.replace(/[^0-9]/g, '');

  const handleBuyWhatsApp = (product: Product) => {
    let message = '';
    if (product.status === 'Vendido') {
      message = encodeURIComponent(
        `Hola ${config.storeName}, vi el ${product.model} (${product.storage}) que figura como vendido en el catálogo. ¿Tienen o recibirán unidades similares disponibles?`
      );
    } else {
      const formattedPrice = formatPrice(product.price, config.currencySymbol);
      message = encodeURIComponent(
        `Hola ${config.storeName}, quiero comprar el ${product.model} (${product.storage}, batería ${product.battery}) por ${formattedPrice}. ¿Sigue disponible para entrega o envío?`
      );
    }
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  const handleLayawayWhatsApp = (product: Product) => {
    const formattedPrice = formatPrice(product.price, config.currencySymbol);
    const depositFormatted = formatPrice(getLayawayAmount(product.price), config.currencySymbol);
    const message = encodeURIComponent(
      `Hola ${config.storeName}, quiero apartar el ${product.model} (${product.storage}, ${formattedPrice}) con el 25% de adelanto (${depositFormatted}). ¿Me compartes los datos para realizar el SINPE o pago?`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  const handleOpenSpecialOrder = () => {
    if (onNavigate) {
      onNavigate('/pedido-especial');
    } else {
      window.history.pushState({}, '', '/pedido-especial');
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (filter === 'available' && p.status === 'Vendido') return false;
      if (filter === 'sold' && p.status !== 'Vendido') return false;
      if (filter === 'favorites' && !validFavoriteSet.has(p.id)) return false;

      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        const cleanQuery = query.replace(/[₡$.,\s]/g, '');
        const formatted = formatPrice(p.price, config.currencySymbol).toLowerCase();
        const cleanFormatted = formatted.replace(/[₡$.,\s]/g, '');
        const rawPrice = String(p.price);
        const searchString = `${p.model} ${p.storage} ${p.condition} ${p.battery} ${rawPrice} ${formatted} ${cleanFormatted}`.toLowerCase();
        if (!searchString.includes(query) && (!cleanQuery || !searchString.includes(cleanQuery))) {
          return false;
        }
      }

      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => {
        const aSold = a.status === 'Vendido' ? 1 : 0;
        const bSold = b.status === 'Vendido' ? 1 : 0;
        if (aSold !== bSold) return aSold - bSold;
        return (a.price || 0) - (b.price || 0);
      });
    }

    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => {
        const aSold = a.status === 'Vendido' ? 1 : 0;
        const bSold = b.status === 'Vendido' ? 1 : 0;
        if (aSold !== bSold) return aSold - bSold;
        return (b.price || 0) - (a.price || 0);
      });
    }

    return sortProducts(list, true);
  }, [products, filter, sortBy, searchQuery, validFavoriteSet, config.currencySymbol]);

  return (
    <section id="catalog" className="py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="text-center mb-10">
        <motion.h2
          className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-apple-text mb-3 [text-wrap:balance]"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          Disponibles para Entrega Inmediata
        </motion.h2>
        <motion.p
          className="text-base sm:text-lg text-apple-gray max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          Cada equipo incluye 2 meses de garantía local, envío a todo Costa Rica y opción de apartado con 25%.
        </motion.p>
      </div>

      {/* Search, Filter Tabs (including Favorites) & Sort Control */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-10">
        <div className="relative w-full lg:w-80">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-apple-gray">
            <Search size={18} />
          </div>
          <input
            type="text"
            placeholder="Buscar modelo, GB o precio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-black/5 rounded-full py-3 pl-11 pr-5 text-apple-text placeholder:text-apple-gray/70 focus:outline-none focus:ring-2 focus:ring-apple-blue/30 transition-shadow text-sm sm:text-base shadow-xs"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 hide-scrollbar">
            <button
              type="button"
              onClick={() => setFilter('available')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'available'
                  ? 'bg-apple-text text-white'
                  : 'bg-white text-apple-gray hover:text-apple-text border border-black/5'
              }`}
            >
              Disponibles <span className="opacity-75 tabular-nums">({counts.available})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-apple-text text-white'
                  : 'bg-white text-apple-gray hover:text-apple-text border border-black/5'
              }`}
            >
              Todos <span className="opacity-75 tabular-nums">({counts.all})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('favorites')}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'favorites'
                  ? 'bg-apple-text text-white'
                  : 'bg-white text-apple-gray hover:text-apple-text border border-black/5'
              }`}
            >
              <Heart
                size={14}
                className={
                  filter === 'favorites'
                    ? 'fill-white text-white'
                    : counts.favorites > 0
                      ? 'fill-red-500 text-red-500'
                      : ''
                }
              />
              <span>
                Favoritos <span className="opacity-75 tabular-nums">({counts.favorites})</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('sold')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'sold'
                  ? 'bg-apple-text text-white'
                  : 'bg-white text-apple-gray hover:text-apple-text border border-black/5'
              }`}
            >
              Vendidos <span className="opacity-75 tabular-nums">({counts.sold})</span>
            </button>
          </div>

          <div className="relative shrink-0">
            <ArrowUpDown
              size={14}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-apple-gray"
            />
            <select
              aria-label="Ordenar equipos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'price-asc' | 'price-desc')}
              className="w-full sm:w-auto appearance-none bg-white border border-black/5 rounded-full pl-9 pr-8 py-2.5 text-xs sm:text-sm font-medium text-apple-text focus:outline-none focus:ring-2 focus:ring-apple-blue/30 cursor-pointer"
            >
              <option value="recent">Más recientes</option>
              <option value="price-asc">Menor precio</option>
              <option value="price-desc">Mayor precio</option>
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-apple-gray"
            />
          </div>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-black/5 p-10 sm:p-14 text-center max-w-xl mx-auto">
          <p className="text-lg sm:text-xl font-semibold text-apple-text mb-2">
            {filter === 'favorites'
              ? 'Todavía no has guardado equipos favoritos'
              : 'No encontramos un equipo exacto en stock'}
          </p>
          <p className="text-sm text-apple-gray leading-relaxed mb-6">
            {filter === 'favorites'
              ? 'Toca el corazón en los iPhones que te interesen para compararlos y tenerlos siempre a mano cuando regreses.'
              : 'Si buscas un modelo, color o almacenamiento específico, podemos cotizártelo e importarlo desde USA a pedido especial.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilter('available');
              }}
              className="px-5 py-2.5 rounded-full bg-apple-bg hover:bg-gray-200 text-apple-text text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Ver disponibles
            </button>
            <button
              type="button"
              onClick={handleOpenSpecialOrder}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-apple-blue hover:bg-apple-blue-hover text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plane size={15} />
              <span>Cotizar pedido especial</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch">
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              config={config}
              isFavorite={validFavoriteSet.has(product.id)}
              onToggleFavorite={toggleFavorite}
              onBuy={handleBuyWhatsApp}
              onLayaway={handleLayawayWhatsApp}
              setActiveGalleryProduct={setActiveGalleryProduct}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {activeGalleryProduct && (
          <Lightbox
            product={activeGalleryProduct.product}
            images={activeGalleryProduct.images}
            currencySymbol={config.currencySymbol}
            onBuy={handleBuyWhatsApp}
            onLayaway={handleLayawayWhatsApp}
            onClose={() => setActiveGalleryProduct(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
