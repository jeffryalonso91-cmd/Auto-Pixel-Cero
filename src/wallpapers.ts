import localforage from 'localforage';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  deleteDoc,
  getDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

import eclipseImg from './assets/images/wallpaper_dynamic_eclipse_1797557977925.jpg';
import prismImg from './assets/images/wallpaper_dynamic_prism_1797557978478.jpg';
import horizonImg from './assets/images/wallpaper_notch_horizon_1797557979330.jpg';
import silkImg from './assets/images/wallpaper_universal_silk_1797557978530.jpg';

export type WallpaperCategory = 'dynamic-island' | 'notch' | 'universal';

export interface Wallpaper {
  id: string;
  title: string;
  category: WallpaperCategory;
  imageUrl: string;
  subtitle?: string;
  featured?: boolean;
  createdAt: number;
  isStarter?: boolean;
}

export interface WallpaperCategoryMeta {
  id: WallpaperCategory;
  label: string;
  shortLabel: string;
  compatibility: string;
  description: string;
}

export const WALLPAPER_CATEGORIES: WallpaperCategoryMeta[] = [
  {
    id: 'dynamic-island',
    label: 'Isla Dinámica',
    shortLabel: 'Isla Dinámica',
    compatibility: 'iPhone 14 Pro, 15, 16 y 17',
    description: 'Diseños pensados para integrarse con la píldora superior.',
  },
  {
    id: 'notch',
    label: 'Notch clásico',
    shortLabel: 'Notch clásico',
    compatibility: 'iPhone X, 11, 12, 13 y 14',
    description: 'Composiciones limpias que armonizan con el recorte superior.',
  },
  {
    id: 'universal',
    label: 'Universal',
    shortLabel: 'Universal',
    compatibility: 'Todos los iPhone',
    description: 'Balance visual adaptable a cualquier generación de pantalla.',
  },
];

export const CATEGORY_MAP: Record<WallpaperCategory, WallpaperCategoryMeta> = {
  'dynamic-island': WALLPAPER_CATEGORIES[0],
  notch: WALLPAPER_CATEGORIES[1],
  universal: WALLPAPER_CATEGORIES[2],
};

export const STARTER_WALLPAPERS: Wallpaper[] = [
  {
    id: 'starter-eclipse-di',
    title: 'Eclipse OLED',
    category: 'dynamic-island',
    imageUrl: eclipseImg,
    subtitle: 'Halo plateado diseñado alrededor de la Isla Dinámica',
    featured: true,
    createdAt: 1734000004000,
    isStarter: true,
  },
  {
    id: 'starter-prism-di',
    title: 'Onda Titanio',
    category: 'dynamic-island',
    imageUrl: prismImg,
    subtitle: 'Vidrio esmerilado azul cobalto sobre negro puro superior',
    featured: true,
    createdAt: 1734000003000,
    isStarter: true,
  },
  {
    id: 'starter-horizon-notch',
    title: 'Horizonte Volcánico',
    category: 'notch',
    imageUrl: horizonImg,
    subtitle: 'Cielo nocturno que oculta el notch con amanecer cálido',
    featured: true,
    createdAt: 1734000002000,
    isStarter: true,
  },
  {
    id: 'starter-silk-universal',
    title: 'Seda Zafiro',
    category: 'universal',
    imageUrl: silkImg,
    subtitle: 'Cintas líquidas de titanio y zafiro sobre grafito mate',
    featured: false,
    createdAt: 1734000001000,
    isStarter: true,
  },
];

const STARTER_IDS = new Set(STARTER_WALLPAPERS.map((w) => w.id));
const CACHE_KEY = 'pixelcero_wallpapers_cache_v1';
const HIDDEN_STARTERS_CACHE_KEY = 'pixelcero_wallpapers_hidden_starters_v1';
const MAX_IMAGE_CHARS = 580 * 1024; // Comfortably below Firestore's 1MB document limit

export const isValidCategory = (value: unknown): value is WallpaperCategory => {
  return value === 'dynamic-island' || value === 'notch' || value === 'universal';
};

export const mergeWallpapersWithStarters = (
  cloudWallpapers: Wallpaper[],
  hiddenStarterIds: string[] = []
): Wallpaper[] => {
  const hiddenSet = new Set(hiddenStarterIds);
  const byId = new Map<string, Wallpaper>();

  for (const starter of STARTER_WALLPAPERS) {
    if (!hiddenSet.has(starter.id)) {
      byId.set(starter.id, starter);
    }
  }

  for (const item of cloudWallpapers) {
    if (!item || !item.id || !item.imageUrl || !isValidCategory(item.category)) continue;
    byId.set(item.id, {
      ...item,
      isStarter: STARTER_IDS.has(item.id),
    });
  }

  return Array.from(byId.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
};

export const loadCachedWallpapers = async (): Promise<Wallpaper[]> => {
  try {
    const [cachedItems, cachedHidden] = await Promise.all([
      localforage.getItem<Wallpaper[]>(CACHE_KEY),
      localforage.getItem<string[]>(HIDDEN_STARTERS_CACHE_KEY),
    ]);
    if (Array.isArray(cachedItems) && cachedItems.length > 0) {
      return mergeWallpapersWithStarters(cachedItems, Array.isArray(cachedHidden) ? cachedHidden : []);
    }
    if (Array.isArray(cachedHidden) && cachedHidden.length > 0) {
      return mergeWallpapersWithStarters([], cachedHidden);
    }
  } catch {
    // Ignore cache read failures
  }
  return STARTER_WALLPAPERS;
};

const persistLocalCache = async (cloudWallpapers: Wallpaper[], hiddenStarterIds: string[]) => {
  try {
    await Promise.all([
      localforage.setItem(CACHE_KEY, cloudWallpapers),
      localforage.setItem(HIDDEN_STARTERS_CACHE_KEY, hiddenStarterIds),
    ]);
  } catch {
    // Ignore storage quota errors
  }
};

export const subscribeWallpapers = (
  onUpdate: (wallpapers: Wallpaper[]) => void
): (() => void) => {
  let cloudItems: Wallpaper[] = [];
  let hiddenStarterIds: string[] = [];
  let isActive = true;

  const emitMerged = () => {
    if (!isActive) return;
    const merged = mergeWallpapersWithStarters(cloudItems, hiddenStarterIds);
    onUpdate(merged);
    persistLocalCache(cloudItems, hiddenStarterIds);
  };

  // Emit cached data immediately for instant first paint
  loadCachedWallpapers().then((cached) => {
    if (isActive && cached.length > 0) {
      onUpdate(cached);
    }
  });

  const wallpapersQuery = query(
    collection(db, 'wallpapers'),
    orderBy('createdAt', 'desc'),
    limit(60)
  );

  const unsubWallpapers = onSnapshot(
    wallpapersQuery,
    (snapshot) => {
      const nextItems: Wallpaper[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Partial<Wallpaper>;
        if (data && data.imageUrl && isValidCategory(data.category)) {
          nextItems.push({
            id: docSnap.id,
            title: (data.title || 'Fondo Pixel Cero').toString().slice(0, 80),
            category: data.category,
            imageUrl: data.imageUrl,
            subtitle: typeof data.subtitle === 'string' ? data.subtitle.slice(0, 120) : '',
            featured: Boolean(data.featured),
            createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
          });
        }
      });
      cloudItems = nextItems;
      emitMerged();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'wallpapers');
      } catch {
        // Keep cached / starter wallpapers visible if offline or restricted
      }
    }
  );

  const metaRef = doc(db, 'config', 'wallpapers_meta');
  const unsubMeta = onSnapshot(
    metaRef,
    (docSnap) => {
      const data = docSnap.data();
      if (data && Array.isArray(data.hiddenStarterIds)) {
        hiddenStarterIds = data.hiddenStarterIds.filter((x): x is string => typeof x === 'string');
      } else {
        hiddenStarterIds = [];
      }
      emitMerged();
    },
    () => {
      // Non-fatal if meta doc doesn't exist yet
    }
  );

  return () => {
    isActive = false;
    unsubWallpapers();
    unsubMeta();
  };
};

export const saveWallpaper = async (input: {
  id?: string;
  title: string;
  category: WallpaperCategory;
  imageUrl: string;
  subtitle?: string;
  featured?: boolean;
  createdAt?: number;
}): Promise<Wallpaper> => {
  const safeId = (input.id || `wp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128);

  const cleanTitle = input.title.trim().slice(0, 80) || 'Fondo Pixel Cero';
  const cleanSubtitle = (input.subtitle || '').trim().slice(0, 120);

  if (!isValidCategory(input.category)) {
    throw new Error('Categoría inválida. Selecciona Isla Dinámica, Notch clásico o Universal.');
  }
  if (!input.imageUrl || !input.imageUrl.trim()) {
    throw new Error('Debes subir una imagen válida para el fondo.');
  }
  if (input.imageUrl.length > MAX_IMAGE_CHARS) {
    throw new Error('La imagen excede el tamaño máximo permitido. Intenta con otra imagen.');
  }

  const record: Wallpaper = {
    id: safeId,
    title: cleanTitle,
    category: input.category,
    imageUrl: input.imageUrl,
    subtitle: cleanSubtitle,
    featured: Boolean(input.featured),
    createdAt: typeof input.createdAt === 'number' ? input.createdAt : Date.now(),
  };

  try {
    await setDoc(doc(db, 'wallpapers', record.id), {
      id: record.id,
      title: record.title,
      category: record.category,
      imageUrl: record.imageUrl,
      subtitle: record.subtitle || '',
      featured: Boolean(record.featured),
      createdAt: record.createdAt,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallpapers/${record.id}`);
  }

  return record;
};

export const deleteWallpaper = async (id: string): Promise<void> => {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;

  try {
    await deleteDoc(doc(db, 'wallpapers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `wallpapers/${safeId}`);
  }

  if (STARTER_IDS.has(safeId)) {
    const metaRef = doc(db, 'config', 'wallpapers_meta');
    let currentHidden: string[] = [];
    try {
      const snap = await getDoc(metaRef);
      const data = snap.data();
      if (data && Array.isArray(data.hiddenStarterIds)) {
        currentHidden = data.hiddenStarterIds.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // Continue with empty list
    }

    if (!currentHidden.includes(safeId)) {
      const nextHidden = [...currentHidden, safeId];
      try {
        await setDoc(metaRef, { hiddenStarterIds: nextHidden }, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'config/wallpapers_meta');
      }
    }
  }
};

export const restoreStarterWallpapers = async (): Promise<void> => {
  try {
    await setDoc(doc(db, 'config', 'wallpapers_meta'), { hiddenStarterIds: [] }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/wallpapers_meta');
  }
};

/**
 * Optimizes an uploaded wallpaper image into a crisp Retina vertical JPEG
 * (up to 1320px longest edge, < 420KB base64) so it renders razor-sharp on iPhone
 * lock screens while fitting comfortably inside Firestore's 1MB document limit.
 */
export const processWallpaperImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error('No se pudo leer el archivo seleccionado.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        const naturalW = img.naturalWidth || img.width;
        const naturalH = img.naturalHeight || img.height;
        const maxLongEdge = 1320;

        let targetW = naturalW;
        let targetH = naturalH;

        if (naturalW > maxLongEdge || naturalH > maxLongEdge) {
          if (naturalH >= naturalW) {
            targetW = Math.round((naturalW * maxLongEdge) / naturalH);
            targetH = maxLongEdge;
          } else {
            targetH = Math.round((naturalH * maxLongEdge) / naturalW);
            targetW = maxLongEdge;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let quality = 0.88;
        let result = canvas.toDataURL('image/jpeg', quality);
        const targetMaxChars = 420 * 1024;

        while (result.length > targetMaxChars && quality > 0.54) {
          quality = Math.round((quality - 0.06) * 100) / 100;
          result = canvas.toDataURL('image/jpeg', quality);
        }

        // If still slightly above safe limit, scale down 15% and re-encode
        if (result.length > MAX_IMAGE_CHARS) {
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = Math.round(targetW * 0.82);
          smallCanvas.height = Math.round(targetH * 0.82);
          const sCtx = smallCanvas.getContext('2d', { alpha: false });
          if (sCtx) {
            sCtx.imageSmoothingEnabled = true;
            sCtx.imageSmoothingQuality = 'high';
            sCtx.fillStyle = '#000000';
            sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
            sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
            result = smallCanvas.toDataURL('image/jpeg', 0.78);
            smallCanvas.width = 0;
            smallCanvas.height = 0;
          }
        }

        canvas.width = 0;
        canvas.height = 0;
        resolve(result);
      };

      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.src = rawDataUrl;
    };

    reader.onerror = () => reject(new Error('Error al leer la imagen.'));
    reader.readAsDataURL(file);
  });
};

export const slugifyFilename = (title: string): string => {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `pixelcero-${base || 'fondo-iphone'}.jpg`;
};

export const downloadWallpaperFile = async (wallpaper: Wallpaper): Promise<void> => {
  const filename = slugifyFilename(wallpaper.title);

  if (wallpaper.imageUrl.startsWith('data:')) {
    const link = document.createElement('a');
    link.href = wallpaper.imageUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  try {
    const response = await fetch(wallpaper.imageUrl);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
  } catch {
    // Direct fallback
    const link = document.createElement('a');
    link.href = wallpaper.imageUrl;
    link.download = filename;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
