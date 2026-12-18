import ErrorBoundary from './components/ErrorBoundary';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, createContext, useRef } from 'react';
import localforage from 'localforage';
import { supabase } from './supabase';
import { db } from './firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import Header from './components/Header';
import Hero from './components/Hero';
import Catalog from './components/Catalog';
import SpecialServices from './components/SpecialServices';
import TerminosApartado from './components/TerminosApartado';
import TerminosImportacion from './components/TerminosImportacion';
import PedidoEspecial from './components/PedidoEspecial';
import Trust from './components/Trust';
import Footer from './components/Footer';
import Admin from './components/Admin';
import Reviews from './components/Reviews';
import PopupBanner from './components/PopupBanner';
import ScrollToTop from './components/ScrollToTop';
import Wallpapers from './components/Wallpapers';
import WallpapersBanner from './components/WallpapersBanner';
import FAQ from './components/FAQ';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import { PRODUCTS, Product, CONFIG, normalizePrice } from './data';
import { STARTER_WALLPAPERS, subscribeWallpapers, Wallpaper } from './wallpapers';

export const ConfigContext = createContext(CONFIG);

type Route = 'home' | 'admin' | 'terminos-apartado' | 'terminos-importacion' | 'pedido-especial' | 'fondos';

const getInitialRoute = (): Route => {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash;
  const path = window.location.pathname.replace(/\/+$/, '') || '/';

  if (hash === '#admin') return 'admin';
  if (path === '/terminos-apartado' || hash === '#/terminos-apartado' || hash === '#terminos-apartado') {
    return 'terminos-apartado';
  }
  if (path === '/terminos-importacion' || hash === '#/terminos-importacion' || hash === '#terminos-importacion') {
    return 'terminos-importacion';
  }
  if (path === '/pedido-especial' || hash === '#/pedido-especial' || hash === '#pedido-especial') {
    return 'pedido-especial';
  }
  if (path === '/fondos' || hash === '#/fondos' || hash === '#fondos') {
    return 'fondos';
  }
  return 'home';
};

const getInitialProducts = (): Product[] => {
  try {
    let commentsMap: Record<string, string> = {};
    const cachedComments = localStorage.getItem('pixelcero_comments_cache');
    if (cachedComments) {
      try { commentsMap = JSON.parse(cachedComments); } catch (e) {}
    }
    let timestampsMap: Record<string, string | number> = {};
    const cachedTimestamps = localStorage.getItem('pixelcero_timestamps_cache');
    if (cachedTimestamps) {
      try { timestampsMap = JSON.parse(cachedTimestamps); } catch (e) {}
    }
    const cached = localStorage.getItem('pixelcero_products_cache');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p: Product) => ({
          ...p,
          price: normalizePrice(p.price),
          createdAt: p.createdAt || (p as any).created_at || timestampsMap[p.id] || (p.id && p.id.length > 8 ? Number(p.id) : undefined),
          comments: p.comments !== undefined && p.comments !== '' ? p.comments : (commentsMap[p.id] || '')
        }));
      }
    }
  } catch (e) {}
  return PRODUCTS;
};

const getInitialConfig = () => {
  try {
    const cached = localStorage.getItem('pixelcero_config_cache');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && typeof parsed === 'object') {
        const symbol = parsed.currencySymbol === '$' || !parsed.currencySymbol ? '₡' : parsed.currencySymbol;
        return { ...CONFIG, ...parsed, currencySymbol: symbol };
      }
    }
  } catch (e) {}
  return CONFIG;
};

export default function App() {
  const [products, setProducts] = useState<Product[]>(getInitialProducts);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>(STARTER_WALLPAPERS);
  const [storeConfig, setStoreConfig] = useState(getInitialConfig);
  const [currentRoute, setCurrentRoute] = useState<Route>(getInitialRoute);
  const commentsMapRef = useRef<Record<string, string>>({});
  const timestampsMapRef = useRef<Record<string, string | number>>({});

  useEffect(() => {
    const unsubscribe = subscribeWallpapers((nextWallpapers) => {
      setWallpapers(nextWallpapers);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      const cachedComments = localStorage.getItem('pixelcero_comments_cache');
      if (cachedComments) {
        commentsMapRef.current = JSON.parse(cachedComments);
      }
      const cachedTimestamps = localStorage.getItem('pixelcero_timestamps_cache');
      if (cachedTimestamps) {
        timestampsMapRef.current = JSON.parse(cachedTimestamps);
      }
    } catch (e) {}
  }, []);

  const mergeProductsWithComments = (items: Product[], customComments?: Record<string, string>, customTimestamps?: Record<string, string | number>): Product[] => {
    const cMap = customComments || commentsMapRef.current || {};
    const tMap = customTimestamps || timestampsMapRef.current || {};
    return items.map(p => ({
      ...p,
      price: normalizePrice(p.price),
      createdAt: p.createdAt || (p as any).created_at || tMap[p.id] || (p.id && p.id.length > 8 ? Number(p.id) : undefined),
      comments: p.comments !== undefined && p.comments !== '' ? p.comments : (cMap[p.id] || '')
    }));
  };

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(getInitialRoute());
    };
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const navigateTo = (routePath: string) => {
    if (routePath.startsWith('#')) {
      window.location.hash = routePath;
    } else {
      window.history.pushState({}, '', routePath);
      setCurrentRoute(getInitialRoute());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    let productsSubscription: any;
    let configSubscription: any;
    let isMounted = true;
    let hasLoadedFromSupabase = false;

    const persistProductsCache = (items: Product[]) => {
      try {
        localStorage.setItem('pixelcero_products_cache', JSON.stringify(items));
      } catch (e) {
        try { localStorage.removeItem('pixelcero_products_cache'); } catch {}
      }
      localforage.setItem('pixelcero_products_cache', items).catch(() => {});
    };

    if (!isMounted) return;

    // Load from durable localforage cache if available (only before Supabase responds)
    localforage.getItem<Product[]>('pixelcero_products_cache').then((cached) => {
      if (cached && Array.isArray(cached) && cached.length > 0 && isMounted && !hasLoadedFromSupabase) {
        setProducts(cached.map(p => ({
          ...p,
          price: normalizePrice(p.price),
          createdAt: p.createdAt || (p as any).created_at || (p.id && p.id.length > 8 ? Number(p.id) : undefined)
        })));
      }
    }).catch(() => {});

    // Subscriptions (Supabase Realtime)
    productsSubscription = supabase
      .channel('products_changes_' + Math.random().toString(36).substring(7))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
         supabase.from('products').select('*').then(({ data }) => {
           if (data && isMounted) {
             hasLoadedFromSupabase = true;
             const merged = mergeProductsWithComments(data as Product[]);
             setProducts(merged);
             persistProductsCache(merged);
           }
         });
      })
      .subscribe();

    configSubscription = supabase
      .channel('config_changes_' + Math.random().toString(36).substring(7))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_config' }, () => {
         supabase.from('store_config').select('*').in('id', ['store', 'hero', 'favicon', 'socials', 'product_comments', 'product_timestamps']).then(({ data }) => {
           if (data && isMounted) {
             const storeData = data.find((d: any) => d.id === 'store') || {};
             const heroData = data.find((d: any) => d.id === 'hero') || {};
             const faviconData = data.find((d: any) => d.id === 'favicon') || {};
             const socialsData = data.find((d: any) => d.id === 'socials') || {};
             const commentsData = data.find((d: any) => d.id === 'product_comments');
             const timestampsData = data.find((d: any) => d.id === 'product_timestamps');

             let updatedComments = commentsMapRef.current;
             if (commentsData?.store_name) {
               try {
                 updatedComments = JSON.parse(commentsData.store_name);
                 commentsMapRef.current = updatedComments;
                 try { localStorage.setItem('pixelcero_comments_cache', JSON.stringify(updatedComments)); } catch (e) {}
               } catch (e) {}
             }

             let updatedTimestamps = timestampsMapRef.current;
             if (timestampsData?.store_name) {
               try {
                 updatedTimestamps = JSON.parse(timestampsData.store_name);
                 timestampsMapRef.current = updatedTimestamps;
                 try { localStorage.setItem('pixelcero_timestamps_cache', JSON.stringify(updatedTimestamps)); } catch (e) {}
               } catch (e) {}
             }

             setProducts(prev => mergeProductsWithComments(prev, updatedComments, updatedTimestamps));

             let parsedSocials: any = {};
             if (socialsData.store_name) {
               try { parsedSocials = JSON.parse(socialsData.store_name); } catch (e) {}
             }
             
             setStoreConfig(prev => {
               const updated = {
                 ...prev,
                 storeName: storeData.store_name ?? prev.storeName,
                 whatsappNumber: storeData.whatsapp_number ?? prev.whatsappNumber,
                 email: storeData.email ?? prev.email,
                 instagramUrl: storeData.instagram_url ?? prev.instagramUrl,
                 facebookUrl: parsedSocials.facebookUrl ?? storeData.facebook_url ?? prev.facebookUrl,
                 tiktokUrl: parsedSocials.tiktokUrl ?? storeData.tiktok_url ?? prev.tiktokUrl,
                 businessHours: storeData.business_hours ?? prev.businessHours,
                 currencySymbol: (storeData.currency_symbol === '$' || !storeData.currency_symbol) ? '₡' : storeData.currency_symbol,
                 logoUrl: storeData.logo_url ?? prev.logoUrl,
                 
                 popupEnabled: storeData.popup_enabled ?? prev.popupEnabled,
                 popupImageUrl: storeData.popup_image_url ?? prev.popupImageUrl,
                 heroImageUrl: heroData.popup_image_url ?? prev.heroImageUrl
               };
               try { localStorage.setItem('pixelcero_config_cache', JSON.stringify(updated)); } catch (e) {}
               return updated;
             });
           }
         });
      })
      .subscribe();

    // Fast background fetch without blocking UI
    supabase.from('products').select('*').then(({ data, error }) => {
      if (error) {
        console.warn('Network notice fetching products:', error);
      } else if (data && isMounted) {
        hasLoadedFromSupabase = true;
        const merged = mergeProductsWithComments(data as Product[]);
        setProducts(merged);
        persistProductsCache(merged);
      }
    });

    supabase.from('store_config').select('*').in('id', ['store', 'hero', 'favicon', 'socials', 'product_comments', 'product_timestamps']).then(({ data, error }) => {
      if (error) {
        console.warn('Network notice fetching store_config:', error);
      } else if (data && isMounted) {
         const storeData = data.find((d: any) => d.id === 'store') || {};
         const heroData = data.find((d: any) => d.id === 'hero') || {};
         const faviconData = data.find((d: any) => d.id === 'favicon') || {};
         const socialsData = data.find((d: any) => d.id === 'socials') || {};
         const commentsData = data.find((d: any) => d.id === 'product_comments');
         const timestampsData = data.find((d: any) => d.id === 'product_timestamps');

         let updatedComments = commentsMapRef.current;
         if (commentsData?.store_name) {
           try {
             updatedComments = JSON.parse(commentsData.store_name);
             commentsMapRef.current = updatedComments;
             try { localStorage.setItem('pixelcero_comments_cache', JSON.stringify(updatedComments)); } catch (e) {}
           } catch (e) {}
         }

         let updatedTimestamps = timestampsMapRef.current;
         if (timestampsData?.store_name) {
           try {
             updatedTimestamps = JSON.parse(timestampsData.store_name);
             timestampsMapRef.current = updatedTimestamps;
             try { localStorage.setItem('pixelcero_timestamps_cache', JSON.stringify(updatedTimestamps)); } catch (e) {}
           } catch (e) {}
         }

         setProducts(prev => mergeProductsWithComments(prev, updatedComments, updatedTimestamps));

         let parsedSocials: any = {};
         if (socialsData.store_name) {
           try { parsedSocials = JSON.parse(socialsData.store_name); } catch (e) {}
         }
         
         setStoreConfig(prev => {
           const updated = {
             ...prev,
             storeName: storeData.store_name ?? prev.storeName,
             whatsappNumber: storeData.whatsapp_number ?? prev.whatsappNumber,
             email: storeData.email ?? prev.email,
             instagramUrl: storeData.instagram_url ?? prev.instagramUrl,
             facebookUrl: parsedSocials.facebookUrl ?? storeData.facebook_url ?? prev.facebookUrl,
             tiktokUrl: parsedSocials.tiktokUrl ?? storeData.tiktok_url ?? prev.tiktokUrl,
             businessHours: storeData.business_hours ?? prev.businessHours,
             currencySymbol: (storeData.currency_symbol === '$' || !storeData.currency_symbol) ? '₡' : storeData.currency_symbol,
             logoUrl: storeData.logo_url ?? prev.logoUrl,
                 
             popupEnabled: storeData.popup_enabled ?? prev.popupEnabled,
             popupImageUrl: storeData.popup_image_url ?? prev.popupImageUrl,
             heroImageUrl: heroData.popup_image_url ?? prev.heroImageUrl
           };
           try { localStorage.setItem('pixelcero_config_cache', JSON.stringify(updated)); } catch (e) {}
           return updated;
         });
      }
    });

    // Firestore fallback (only used if Supabase has not responded yet, never overwrites authoritative Supabase rows)
    let unsubscribeFirestore: any;
    try {
      unsubscribeFirestore = onSnapshot(collection(db, 'products'), (snapshot) => {
        if (!snapshot.empty && isMounted && !hasLoadedFromSupabase) {
          const fbProducts: Product[] = [];
          snapshot.forEach(docSnap => {
            const d = docSnap.data() as Product;
            if (d && d.id) {
              fbProducts.push(d);
            }
          });
          if (fbProducts.length > 0 && !hasLoadedFromSupabase) {
            setProducts(prev => {
              const existingMap = new Map(prev.map(p => [p.id, p]));
              fbProducts.forEach(fp => {
                if (!existingMap.has(fp.id)) {
                  existingMap.set(fp.id, {
                    ...fp,
                    price: normalizePrice(fp.price),
                    createdAt: fp.createdAt || (fp as any).created_at || (fp.id && fp.id.length > 8 ? Number(fp.id) : undefined)
                  });
                }
              });
              return Array.from(existingMap.values());
            });
          }
        }
      }, () => {});
    } catch (e) {}

    return () => {
      isMounted = false;
      if (productsSubscription) supabase.removeChannel(productsSubscription);
      if (configSubscription) supabase.removeChannel(configSubscription);
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }, []);

  useEffect(() => {
    const brand = storeConfig.storeName || 'Pixel Cero';
    const origin =
      typeof window !== 'undefined' && window.location.hostname.includes('pixelcerocr.com')
        ? 'https://pixelcerocr.com'
        : typeof window !== 'undefined'
          ? window.location.origin
          : 'https://pixelcerocr.com';

    const seoByRoute: Record<
      Route,
      { title: string; description: string; path: string; robots: string }
    > = {
      home: {
        title: `${brand} Costa Rica | Venta de iPhones Seminuevos y Apple`,
        description: `Compra iPhones seminuevos en Costa Rica con garantía, entrega inmediata, sistema de apartados y pedidos especiales Apple desde USA en ${brand}.`,
        path: '/',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      },
      'pedido-especial': {
        title: `Pedidos Especiales e Importación Apple desde USA | ${brand}`,
        description: `Importamos cualquier iPhone, MacBook, iPad o producto Apple desde USA a Costa Rica con garantía certificada y saldo contra entrega en ${brand}.`,
        path: '/pedido-especial',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      },
      'terminos-apartado': {
        title: `Sistema de Apartados de iPhones | ${brand} Costa Rica`,
        description: `Apartá tu iPhone disponible para entrega inmediata en Costa Rica con un 25% de adelanto y hasta 45 días naturales de plazo en ${brand}.`,
        path: '/terminos-apartado',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      },
      'terminos-importacion': {
        title: `Términos de Importación a Pedido Especial | ${brand} Costa Rica`,
        description: `Conocé las condiciones, plazos de entrega y garantía certificada para importar equipos Apple desde Estados Unidos con ${brand}.`,
        path: '/terminos-importacion',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      },
      fondos: {
        title: `Fondos de Pantalla para iPhone (Isla Dinámica y Notch) | ${brand}`,
        description: `Descarga gratis fondos de pantalla HD para iPhone organizados por Isla Dinámica, Notch clásico y Universal con vista previa en vivo en ${brand}.`,
        path: '/fondos',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      },
      admin: {
        title: `Administración | ${brand}`,
        description: `Panel de administración de inventario y configuración de ${brand}.`,
        path: '/',
        robots: 'noindex, nofollow',
      },
    };

    const meta = seoByRoute[currentRoute] || seoByRoute.home;
    const canonicalUrl = `${origin}${meta.path}`;

    document.title = meta.title;

    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:site_name', brand);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);

    let canonicalLink = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    // Google Search no indexa favicons con URLs "data:image/...".
    // Solo actualizamos el href dinámicamente si es una URL pública http(s) o ruta estática,
    // manteniendo /favicon.png como icono rastreable por Googlebot.
    if (storeConfig.logoUrl && !storeConfig.logoUrl.startsWith('data:')) {
      let link = document.querySelector("link[rel='icon']") as HTMLLinkElement;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = storeConfig.logoUrl;

      let appleLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement;
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        document.head.appendChild(appleLink);
      }
      appleLink.href = storeConfig.logoUrl;

      let shortcutLink = document.querySelector("link[rel='shortcut icon']") as HTMLLinkElement;
      if (!shortcutLink) {
        shortcutLink = document.createElement('link');
        shortcutLink.rel = 'shortcut icon';
        document.head.appendChild(shortcutLink);
      }
      shortcutLink.href = storeConfig.logoUrl;
    }
  }, [storeConfig.logoUrl, storeConfig.storeName, currentRoute]);

  useEffect(() => {
    const scriptId = 'pixelcero-catalog-jsonld';
    const availableProducts = products.filter(p => p.status !== 'Vendido' && p.price > 0).slice(0, 20);
    if (availableProducts.length === 0) return;

    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `Catálogo disponible en ${storeConfig.storeName || 'Pixel Cero'}`,
      numberOfItems: availableProducts.length,
      itemListElement: availableProducts.map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: `${p.model}${p.storage ? ` ${p.storage}` : ''}`,
          description:
            p.comments && p.comments.trim()
              ? p.comments.trim()
              : `${p.model} ${p.storage || ''} en condición ${p.condition || 'Excelente'}, batería ${p.battery || '100%'}, con garantía en Costa Rica.`,
          brand: {
            '@type': 'Brand',
            name: 'Apple',
          },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'CRC',
            price: normalizePrice(p.price),
            availability: 'https://schema.org/InStock',
            itemCondition:
              (p.condition || '').toLowerCase().includes('nuevo')
                ? 'https://schema.org/NewCondition'
                : 'https://schema.org/UsedCondition',
            url: 'https://pixelcerocr.com/#catalog',
          },
        },
      })),
    };

    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(itemListSchema);
  }, [products, storeConfig.storeName]);

  if (currentRoute === 'admin') {
    return (
      <ErrorBoundary>
        <Admin
          products={products}
          setProducts={setProducts}
          storeConfig={storeConfig}
          setStoreConfig={setStoreConfig}
          wallpapers={wallpapers}
        />
      </ErrorBoundary>
    );
  }

  if (currentRoute === 'fondos') {
    return (
      <ConfigContext.Provider value={storeConfig}>
        <Wallpapers
          wallpapers={wallpapers}
          onBack={() => navigateTo('/')}
          onNavigate={navigateTo}
        />
        <ScrollToTop />
      </ConfigContext.Provider>
    );
  }

  if (currentRoute === 'terminos-apartado') {
    return (
      <ConfigContext.Provider value={storeConfig}>
        <TerminosApartado onBack={() => navigateTo('/')} />
        <ScrollToTop />
      </ConfigContext.Provider>
    );
  }

  if (currentRoute === 'terminos-importacion') {
    return (
      <ConfigContext.Provider value={storeConfig}>
        <TerminosImportacion onBack={() => navigateTo('/')} />
        <ScrollToTop />
      </ConfigContext.Provider>
    );
  }

  if (currentRoute === 'pedido-especial') {
    return (
      <ConfigContext.Provider value={storeConfig}>
        <PedidoEspecial onBack={() => navigateTo('/')} onNavigate={navigateTo} />
      </ConfigContext.Provider>
    );
  }

  const availableCount = products.filter(p => p.status !== 'Vendido').length;

  return (
    <ConfigContext.Provider value={storeConfig}>
      <div className="min-h-screen bg-apple-bg selection:bg-apple-blue selection:text-white">
        <Header onNavigate={navigateTo} />
        <main>
          <Hero onNavigate={navigateTo} availableCount={availableCount} />
          <Catalog products={products} onNavigate={navigateTo} />
          <SpecialServices onNavigate={navigateTo} />
          <Reviews />
          <Trust />
          <FAQ />
          <WallpapersBanner wallpapers={wallpapers} onNavigate={navigateTo} />
        </main>
        <Footer onNavigate={navigateTo} />
        <PopupBanner />
        <FloatingWhatsApp onNavigate={navigateTo} />
        <ScrollToTop />
      </div>
    </ConfigContext.Provider>
  );
}
