import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect, useContext } from 'react';
import { ConfigContext } from '../App';
import SocialLinks from './SocialIcons';
import { CostaRicaFlag, CostaRicaStripe } from './CostaRicaAccent';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  onNavigate?: (route: string) => void;
}

export default function Header({ onNavigate }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const config = useContext(ConfigContext);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleHomeClick = (e: React.MouseEvent) => {
    if (window.location.pathname !== '/' || window.location.hash) {
      e.preventDefault();
      if (onNavigate) {
        onNavigate('/');
      } else {
        window.history.pushState({}, '', '/');
        window.dispatchEvent(new PopStateEvent('popstate'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleSectionClick = (e: React.MouseEvent, hash: string) => {
    if (window.location.pathname !== '/' && onNavigate) {
      e.preventDefault();
      onNavigate('/' + hash);
    }
  };

  const handleRouteClick = (e: React.MouseEvent, route: string) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(route);
    } else {
      window.history.pushState({}, '', route);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isWallpapersRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname.replace(/\/+$/, '') === '/fondos' ||
      window.location.hash === '#fondos' ||
      window.location.hash === '#/fondos');

  return (
    <motion.header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
        scrolled || mobileMenuOpen ? 'bg-white/95 backdrop-blur-md shadow-sm' : 'bg-transparent'
      }`}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <CostaRicaStripe className="w-full h-[3px]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <a href="/" onClick={handleHomeClick} className="flex items-center gap-2 sm:gap-3 font-semibold text-base sm:text-lg tracking-tight text-apple-text shrink min-w-0">
          {config.logoUrl && (
            <img src={config.logoUrl} alt={`${config.storeName} Logo`} className="h-7 sm:h-8 w-auto object-contain shrink-0" />
          )}
          <span className="truncate">{config.storeName}</span>
          <span className="h-3.5 w-px bg-black/15 shrink-0" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-apple-gray tracking-normal whitespace-nowrap shrink-0">
            <CostaRicaFlag className="w-[17px] h-[11px]" />
            <span>CR</span>
          </span>
        </a>

        <div className="flex items-center gap-1.5 sm:gap-6 shrink-0">
          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium">
            <a href="/" onClick={handleHomeClick} className="text-apple-text/80 hover:text-apple-text transition-colors py-1 whitespace-nowrap shrink-0">Inicio</a>
            <a href="/#catalog" onClick={(e) => handleSectionClick(e, '#catalog')} className="text-apple-text/80 hover:text-apple-text transition-colors py-1 whitespace-nowrap shrink-0">Disponibles</a>
            <a href="/#servicios" onClick={(e) => handleSectionClick(e, '#servicios')} className="text-apple-text/80 hover:text-apple-text transition-colors py-1 whitespace-nowrap shrink-0">Apartados</a>
            <a
              href="/fondos"
              onClick={(e) => handleRouteClick(e, '/fondos')}
              className={`transition-colors py-1 whitespace-nowrap shrink-0 ${
                isWallpapersRoute
                  ? 'text-apple-blue font-semibold'
                  : 'text-apple-text/80 hover:text-apple-text'
              }`}
            >
              Fondos
            </a>
            <a href="/#reviews" onClick={(e) => handleSectionClick(e, '#reviews')} className="text-apple-text/80 hover:text-apple-text transition-colors py-1 whitespace-nowrap shrink-0">Reseñas</a>
            <a href="/#contact" onClick={(e) => handleSectionClick(e, '#contact')} className="text-apple-text/80 hover:text-apple-text transition-colors py-1 whitespace-nowrap shrink-0">Contacto</a>
          </nav>
          
          <div className="h-4 w-px bg-gray-200 hidden md:block" />
          
          {/* Social Links */}
          <SocialLinks config={config} variant="header" size={18} />

          {/* Mobile Menu Button matching reference screenshot */}
          <button
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="md:hidden w-10 h-10 rounded-xl bg-gray-100/90 flex items-center justify-center text-apple-text hover:bg-gray-200 active:scale-95 transition-all focus:outline-none ml-2"
            aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="md:hidden overflow-hidden bg-white/98 backdrop-blur-xl border-b border-gray-200/80 shadow-lg px-6 py-4"
          >
            <nav className="flex flex-col gap-1 text-base font-medium text-apple-text">
              <a
                href="/"
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  handleHomeClick(e);
                }}
                className="py-2.5 px-3 rounded-xl hover:bg-black/5 active:bg-black/10 transition-colors"
              >
                Inicio
              </a>
              <a
                href="/#catalog"
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  handleSectionClick(e, '#catalog');
                }}
                className="py-2.5 px-3 rounded-xl hover:bg-black/5 active:bg-black/10 transition-colors"
              >
                Disponibles
              </a>
              <a
                href="/#servicios"
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  handleSectionClick(e, '#servicios');
                }}
                className="py-2.5 px-3 rounded-xl hover:bg-black/5 active:bg-black/10 transition-colors"
              >
                Apartados
              </a>
              <a
                href="/fondos"
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  handleRouteClick(e, '/fondos');
                }}
                className={`py-2.5 px-3 rounded-xl hover:bg-black/5 active:bg-black/10 transition-colors ${
                  isWallpapersRoute ? 'text-apple-blue font-semibold' : ''
                }`}
              >
                Fondos de Pantalla
              </a>
              <a
                href="/#reviews"
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  handleSectionClick(e, '#reviews');
                }}
                className="py-2.5 px-3 rounded-xl hover:bg-black/5 active:bg-black/10 transition-colors"
              >
                Reseñas
              </a>
              <a
                href="/#contact"
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  handleSectionClick(e, '#contact');
                }}
                className="py-2.5 px-3 rounded-xl hover:bg-black/5 active:bg-black/10 transition-colors"
              >
                Contacto
              </a>
            </nav>

            <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-apple-gray">
                <CostaRicaFlag className="w-[16px] h-[11px]" />
                <span>Tienda 100% costarricense</span>
              </span>
              <SocialLinks config={config} variant="header" size={19} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
