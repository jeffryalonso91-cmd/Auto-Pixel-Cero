import React, { useContext } from 'react';
import { ConfigContext } from '../App';
import SocialLinks from './SocialIcons';
import { CostaRicaFlag, CostaRicaStripe } from './CostaRicaAccent';

interface FooterProps {
  onNavigate?: (route: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const config = useContext(ConfigContext);
  const currentYear = new Date().getFullYear();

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
    <footer id="contact" className="bg-apple-bg relative">
      <CostaRicaStripe className="w-full h-[3px]" />
      <div className="py-20 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start gap-10 mb-16">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <h2 className="text-xl font-semibold tracking-tight">{config.storeName}</h2>
              <span className="h-3.5 w-px bg-black/15" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-apple-gray">
                <CostaRicaFlag className="w-[17px] h-[11px]" decorative={false} />
                <span>Costa Rica</span>
              </span>
            </div>
            <p className="text-apple-gray max-w-xs mb-4">
              Dispositivos Apple reacondicionados premium. Calidad en la que puedes confiar, precios que te encantarán.
            </p>
            <p className="text-xs font-medium text-apple-text/80 mb-6">
              Tienda 100% costarricense <span className="text-apple-gray mx-1" aria-hidden="true">&middot;</span> Pagos con SINPE Móvil y tarjetas
            </p>
            
            <div className="mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-apple-gray block mb-3">Síguenos en redes</span>
              <SocialLinks config={config} size={20} />
            </div>
          </div>
        
        <div className="flex flex-col sm:flex-row flex-wrap gap-10 sm:gap-14 md:gap-16">
          <div>
            <h3 className="font-semibold tracking-tight mb-4">Términos y Políticas</h3>
            <ul className="space-y-3 text-sm text-apple-gray">
              <li>
                <a 
                  href="/terminos-apartado" 
                  onClick={(e) => handleLinkClick(e, '/terminos-apartado')}
                  className="hover:text-apple-text transition-colors"
                >
                  Términos de Apartado
                </a>
              </li>
              <li>
                <a 
                  href="/terminos-importacion" 
                  onClick={(e) => handleLinkClick(e, '/terminos-importacion')}
                  className="hover:text-apple-text transition-colors"
                >
                  Términos de Importación
                </a>
              </li>
              <li>
                <a 
                  href="/fondos" 
                  onClick={(e) => handleLinkClick(e, '/fondos')}
                  className="hover:text-apple-text transition-colors"
                >
                  Fondos de Pantalla
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold tracking-tight mb-4">Contacto</h3>
            <ul className="space-y-3 text-sm text-apple-gray">
              <li>WhatsApp: {config.whatsappNumber}</li>
              <li>{config.email}</li>
              <li><a href="#admin" className="hover:text-apple-text transition-colors">Panel Admin</a></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold tracking-tight mb-4">Horario de Atención</h3>
            <ul className="space-y-3 text-sm text-apple-gray">
              <li>{config.businessHours}</li>
            </ul>
          </div>
        </div>
      </div>
      
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 pt-8 border-t border-gray-200 text-xs text-apple-gray">
          <p>&copy; {currentYear} {config.storeName}. Todos los derechos reservados.</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-apple-text/75 font-medium">
              <CostaRicaFlag className="w-[15px] h-[10px]" />
              <span>Hecho en Costa Rica</span>
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>No afiliado con Apple Inc.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
