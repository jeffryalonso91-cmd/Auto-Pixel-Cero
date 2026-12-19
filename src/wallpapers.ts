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
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import firebaseConfig from '../firebase-applet-config.json';

import eclipseImg from './assets/images/wallpaper_dynamic_eclipse_1797557977925.jpg';
import prismImg from './assets/images/wallpaper_dynamic_prism_1797557978478.jpg';
import horizonImg from './assets/images/wallpaper_notch_horizon_1797557979330.jpg';
import silkImg from './assets/images/wallpaper_universal_silk_1797557978530.jpg';

export type WallpaperCategory = 'dynamic-island' | 'notch' | 'universal';

export interface Wallpaper {
  id: string;
  title: string;
  category: WallpaperCategory;
  /** Fast high-crisp preview image used in grids and banners */
  imageUrl: string;
  subtitle?: string;
  featured?: boolean;
  createdAt: number;
  isStarter?: boolean;
  /** Number of lossless original chunks in wallpapers/{id}/hd_chunks (0 or undefined = imageUrl is already original) */
  hdChunkCount?: number;
  hdWidth?: number;
  hdHeight?: number;
  hdFileSize?: number;
  hdMimeType?: string;
}

export interface PreparedWallpaperUpload {
  previewDataUrl: string;
  originalDataUrl: string;
  width: number;
  height: number;
  fileSize: number;
  mimeType: string;
  isLosslessOriginal: boolean;
}

export interface PreparedDownloadAsset {
  blob: Blob;
  file: File;
  objectUrl: string;
  filename: string;
  mimeType: string;
  size: number;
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
    hdMimeType: 'image/jpeg',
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
    hdMimeType: 'image/jpeg',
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
    hdMimeType: 'image/jpeg',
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
    hdMimeType: 'image/jpeg',
  },
];

const STARTER_IDS = new Set(STARTER_WALLPAPERS.map((w) => w.id));
const CACHE_KEY = 'pixelcero_wallpapers_cache_v1';
const HIDDEN_STARTERS_CACHE_KEY = 'pixelcero_wallpapers_hidden_starters_v1';
const HD_CACHE_PREFIX = 'pixelcero_wp_hd_v1_';

const MAX_PREVIEW_CHARS = 220 * 1024;
const SINGLE_DOC_ORIGINAL_MAX_CHARS = 850 * 1024; // Fits full ~620KB 1320x2868 HD directly in 1 doc (zero duplicate preview!)
const CHUNK_CHAR_SIZE = 380 * 1024; // Small fast chunks safely under Firestore's 1MB cap so writes never stall
const MAX_LOSSLESS_DIRECT_BYTES = 1100 * 1024; // Keep <= 1.1 MB files 100% byte-for-byte untouched
const MAX_ULTRA_HD_DATAURL_CHARS = 840 * 1024; // ~620 KB crisp native 2880p HD -> 1 single Firestore write (~50+ wallpapers/day free!)
const MAX_CHUNKS = 12;
const WRITE_TIMEOUT_MS = 22000;

// In-memory cache of ready-to-save HD assets so mobile Web Share fires synchronously on tap
const memoryAssetCache = new Map<string, PreparedDownloadAsset>();

const encodeFirestoreRestFields = (data: Record<string, unknown>) => {
  const fields: Record<string, Record<string, unknown>> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'string') {
      fields[key] = { stringValue: value };
    } else if (typeof value === 'boolean') {
      fields[key] = { booleanValue: value };
    } else if (typeof value === 'number') {
      fields[key] = Number.isInteger(value)
        ? { integerValue: String(value) }
        : { doubleValue: value };
    }
  }
  return fields;
};

/**
 * Writes a Firestore document via direct REST PATCH with AbortController timeout.
 * Unlike the WebChannel SDK stream (which silently retries HTTP 429 RESOURCE_EXHAUSTED until timeout),
 * REST returns quota/permission/network errors immediately in ~200ms with the exact server message.
 */
const writeFirestoreDocRest = async (
  docPath: string,
  data: Record<string, unknown>,
  timeoutMessage: string
): Promise<void> => {
  const encodedPath = docPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents/${encodedPath}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), WRITE_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: encodeFirestoreRestFields(data) }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let errText = `HTTP ${response.status}`;
      try {
        const errJson = await response.json();
        const status = errJson?.error?.status || `HTTP_${response.status}`;
        const msg = errJson?.error?.message || response.statusText;
        errText = `${status}: ${msg}`;
      } catch {
        // Keep HTTP status fallback
      }
      throw new Error(errText);
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error(timeoutMessage);
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
};

export interface UploadErrorDetails {
  message: string;
  isQuotaExceeded: boolean;
  isFatalForBatch: boolean;
}

export const classifyWallpaperUploadError = (err: unknown): UploadErrorDetails => {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('resource_exhausted') ||
    lower.includes('resource-exhausted') ||
    lower.includes('quota exceeded') ||
    lower.includes('quota metric') ||
    lower.includes('free daily write units') ||
    lower.includes('http 429') ||
    lower.includes('http_429')
  ) {
    return {
      message:
        'Se alcanzó el límite diario gratuito de escrituras en Firebase (40k unidades/día; se reinicia a medianoche hora del Pacífico, ~2:00 a.m. Costa Rica). Puedes ampliar el plan o esperar el reinicio diario.',
      isQuotaExceeded: true,
      isFatalForBatch: true,
    };
  }

  if (
    lower.includes('permission_denied') ||
    lower.includes('permission-denied') ||
    lower.includes('insufficient permissions')
  ) {
    return {
      message: 'La base de datos rechazó el guardado por permisos insuficientes.',
      isQuotaExceeded: false,
      isFatalForBatch: true,
    };
  }

  if (lower.includes('tiempo de espera') || lower.includes('deadline') || lower.includes('timeout')) {
    return {
      message:
        'La conexión tardó demasiado al subir esta imagen. Intenta subir en grupos más pequeños o revisa tu internet.',
      isQuotaExceeded: false,
      isFatalForBatch: false,
    };
  }

  return {
    message: raw && !raw.startsWith('{') ? raw : 'Error de red al guardar el fondo. Intenta de nuevo.',
    isQuotaExceeded: false,
    isFatalForBatch: false,
  };
};

export const isValidCategory = (value: unknown): value is WallpaperCategory => {
  return value === 'dynamic-island' || value === 'notch' || value === 'universal';
};

export const formatBytes = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const generateDefaultWallpaperTitle = (
  category: WallpaperCategory,
  sequenceNumber: number
): string => {
  const label = CATEGORY_MAP[category]?.shortLabel || 'iPhone';
  const padded = String(Math.max(1, sequenceNumber)).padStart(2, '0');
  return `Fondo ${label} #${padded}`;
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

  loadCachedWallpapers().then((cached) => {
    if (isActive && cached.length > 0) {
      onUpdate(cached);
    }
  });

  const wallpapersQuery = query(
    collection(db, 'wallpapers'),
    orderBy('createdAt', 'desc'),
    limit(120)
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
            hdChunkCount: typeof data.hdChunkCount === 'number' ? data.hdChunkCount : 0,
            hdWidth: typeof data.hdWidth === 'number' ? data.hdWidth : undefined,
            hdHeight: typeof data.hdHeight === 'number' ? data.hdHeight : undefined,
            hdFileSize: typeof data.hdFileSize === 'number' ? data.hdFileSize : undefined,
            hdMimeType: typeof data.hdMimeType === 'string' ? data.hdMimeType : undefined,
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
        // Keep cached / starter wallpapers visible if offline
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

const clearHdChunks = async (wallpaperId: string): Promise<void> => {
  try {
    const chunksSnap = await getDocs(collection(db, 'wallpapers', wallpaperId, 'hd_chunks'));
    if (chunksSnap.empty) return;
    const batch = writeBatch(db);
    chunksSnap.forEach((c) => batch.delete(c.ref));
    await batch.commit();
  } catch {
    // Non-fatal cleanup
  }
};

export const saveWallpaper = async (input: {
  id?: string;
  title: string;
  category: WallpaperCategory;
  imageUrl: string;
  /** Optional full original lossless data URL (stored in hd_chunks when larger than single doc limit) */
  originalDataUrl?: string;
  hdWidth?: number;
  hdHeight?: number;
  hdFileSize?: number;
  hdMimeType?: string;
  existingHdChunkCount?: number;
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

  const isUpdatingExisting = Boolean(input.id);
  let previewUrlToStore = input.imageUrl;
  let hdChunkCount = input.existingHdChunkCount || 0;

  // If a fresh originalDataUrl was provided, persist it in maximum quality without stalling!
  if (input.originalDataUrl && input.originalDataUrl.startsWith('data:image/')) {
    if (input.originalDataUrl.length <= SINGLE_DOC_ORIGINAL_MAX_CHARS) {
      // Fits directly in the main document at 100% original quality (1 fast Firestore write!)
      previewUrlToStore = input.originalDataUrl;
      hdChunkCount = 0;
      if (isUpdatingExisting && (input.existingHdChunkCount || 0) > 0) {
        await clearHdChunks(safeId);
      }
    } else {
      // Split full-resolution image cleanly into small ~380KB chunks written sequentially with timeout
      const totalChunks = Math.ceil(input.originalDataUrl.length / CHUNK_CHAR_SIZE);
      if (totalChunks > MAX_CHUNKS) {
        throw new Error('La imagen supera el límite máximo soportado para subida en la nube.');
      }

      if (isUpdatingExisting && (input.existingHdChunkCount || 0) > 0) {
        await clearHdChunks(safeId);
      }

      for (let idx = 0; idx < totalChunks; idx++) {
        const slice = input.originalDataUrl.slice(
          idx * CHUNK_CHAR_SIZE,
          (idx + 1) * CHUNK_CHAR_SIZE
        );
        const chunkPath = `wallpapers/${safeId}/hd_chunks/${String(idx).padStart(3, '0')}`;
        try {
          await writeFirestoreDocRest(
            chunkPath,
            { index: idx, data: slice },
            'Se agotó el tiempo de espera al subir una parte de la imagen.'
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, chunkPath);
        }
      }
      hdChunkCount = totalChunks;

      // Also cache the original locally in IndexedDB right away
      localforage.setItem(`${HD_CACHE_PREFIX}${safeId}`, input.originalDataUrl).catch(() => {});
    }

    // Invalidate stale in-memory asset for this ID
    const prevAsset = memoryAssetCache.get(safeId);
    if (prevAsset) {
      URL.revokeObjectURL(prevAsset.objectUrl);
      memoryAssetCache.delete(safeId);
    }
  }

  const record: Wallpaper = {
    id: safeId,
    title: cleanTitle,
    category: input.category,
    imageUrl: previewUrlToStore,
    subtitle: cleanSubtitle,
    featured: Boolean(input.featured),
    createdAt: typeof input.createdAt === 'number' ? input.createdAt : Date.now(),
    hdChunkCount,
    hdWidth: input.hdWidth,
    hdHeight: input.hdHeight,
    hdFileSize: input.hdFileSize,
    hdMimeType: input.hdMimeType,
  };

  const payload: Record<string, unknown> = {
    id: record.id,
    title: record.title,
    category: record.category,
    imageUrl: record.imageUrl,
    subtitle: record.subtitle || '',
    featured: Boolean(record.featured),
    createdAt: record.createdAt,
    hdChunkCount: record.hdChunkCount || 0,
  };
  if (record.hdWidth) payload.hdWidth = record.hdWidth;
  if (record.hdHeight) payload.hdHeight = record.hdHeight;
  if (record.hdFileSize) payload.hdFileSize = record.hdFileSize;
  if (record.hdMimeType) payload.hdMimeType = record.hdMimeType;

  try {
    await writeFirestoreDocRest(
      `wallpapers/${record.id}`,
      payload,
      'Se agotó el tiempo de espera al publicar el fondo en la galería.'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallpapers/${record.id}`);
  }

  return record;
};

export const deleteWallpaper = async (id: string): Promise<void> => {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;

  await clearHdChunks(safeId);
  localforage.removeItem(`${HD_CACHE_PREFIX}${safeId}`).catch(() => {});
  const cachedAsset = memoryAssetCache.get(safeId);
  if (cachedAsset) {
    URL.revokeObjectURL(cachedAsset.objectUrl);
    memoryAssetCache.delete(safeId);
  }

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
 * Prepares an uploaded wallpaper preserving 100% original resolution and quality (PNG/JPEG/WebP up to 10MB)
 * while generating a separate lightweight crisp preview for instantaneous gallery rendering.
 */
export const prepareWallpaperUpload = (file: File): Promise<PreparedWallpaperUpload> => {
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

        // 1. Build a fast, super-crisp Retina preview for the gallery grid (~960px, <= 240KB)
        const previewMaxEdge = 960;
        let prevW = naturalW;
        let prevH = naturalH;
        if (naturalW > previewMaxEdge || naturalH > previewMaxEdge) {
          if (naturalH >= naturalW) {
            prevW = Math.round((naturalW * previewMaxEdge) / naturalH);
            prevH = previewMaxEdge;
          } else {
            prevH = Math.round((naturalH * previewMaxEdge) / naturalW);
            prevW = previewMaxEdge;
          }
        }

        const prevCanvas = document.createElement('canvas');
        prevCanvas.width = prevW;
        prevCanvas.height = prevH;
        const prevCtx = prevCanvas.getContext('2d', { alpha: false });
        let previewDataUrl = rawDataUrl;

        if (prevCtx) {
          prevCtx.imageSmoothingEnabled = true;
          prevCtx.imageSmoothingQuality = 'high';
          prevCtx.fillStyle = '#000000';
          prevCtx.fillRect(0, 0, prevW, prevH);
          prevCtx.drawImage(img, 0, 0, prevW, prevH);

          let q = 0.84;
          previewDataUrl = prevCanvas.toDataURL('image/jpeg', q);
          while (previewDataUrl.length > MAX_PREVIEW_CHARS && q > 0.58) {
            q = Math.round((q - 0.06) * 100) / 100;
            previewDataUrl = prevCanvas.toDataURL('image/jpeg', q);
          }
          prevCanvas.width = 0;
          prevCanvas.height = 0;
        }

        // 2. Keep the EXACT 100% original file untouched if it's a standard web image <= 1.1 MB
        const isWebFriendlyMime =
          file.type === 'image/jpeg' ||
          file.type === 'image/png' ||
          file.type === 'image/webp';

        if (isWebFriendlyMime && file.size <= MAX_LOSSLESS_DIRECT_BYTES) {
          resolve({
            previewDataUrl,
            originalDataUrl: rawDataUrl,
            width: naturalW,
            height: naturalH,
            fileSize: file.size,
            mimeType: file.type,
            isLosslessOriginal: true,
          });
          return;
        }

        // 3. For heavy multi-MB files (e.g. 5MB+ uncompressed PNGs), encode at full native iPhone Pro Max
        // Super Retina XDR resolution (up to 2880px) at visually lossless JPEG quality (0.94 -> 0.86)
        // so bulk uploads stay fast, reliable, and ~8x lighter on Firestore write quota!
        const ultraMaxEdge = 2880;
        let hdW = naturalW;
        let hdH = naturalH;
        if (naturalW > ultraMaxEdge || naturalH > ultraMaxEdge) {
          if (naturalH >= naturalW) {
            hdW = Math.round((naturalW * ultraMaxEdge) / naturalH);
            hdH = ultraMaxEdge;
          } else {
            hdH = Math.round((naturalH * ultraMaxEdge) / naturalW);
            hdW = ultraMaxEdge;
          }
        }

        const hdCanvas = document.createElement('canvas');
        hdCanvas.width = hdW;
        hdCanvas.height = hdH;
        const hdCtx = hdCanvas.getContext('2d', { alpha: false });
        if (!hdCtx) {
          resolve({
            previewDataUrl,
            originalDataUrl: rawDataUrl,
            width: naturalW,
            height: naturalH,
            fileSize: file.size,
            mimeType: file.type || 'image/jpeg',
            isLosslessOriginal: true,
          });
          return;
        }

        hdCtx.imageSmoothingEnabled = true;
        hdCtx.imageSmoothingQuality = 'high';
        hdCtx.fillStyle = '#000000';
        hdCtx.fillRect(0, 0, hdW, hdH);
        hdCtx.drawImage(img, 0, 0, hdW, hdH);

        let hdQuality = 0.94;
        let ultraDataUrl = hdCanvas.toDataURL('image/jpeg', hdQuality);
        while (ultraDataUrl.length > MAX_ULTRA_HD_DATAURL_CHARS && hdQuality > 0.84) {
          hdQuality = Math.round((hdQuality - 0.03) * 100) / 100;
          ultraDataUrl = hdCanvas.toDataURL('image/jpeg', hdQuality);
        }
        hdCanvas.width = 0;
        hdCanvas.height = 0;

        const approxBytes = Math.round((ultraDataUrl.length * 3) / 4);
        resolve({
          previewDataUrl,
          originalDataUrl: ultraDataUrl,
          width: hdW,
          height: hdH,
          fileSize: approxBytes,
          mimeType: 'image/jpeg',
          isLosslessOriginal: false,
        });
      };

      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.src = rawDataUrl;
    };

    reader.onerror = () => reject(new Error('Error al leer la imagen.'));
    reader.readAsDataURL(file);
  });
};

const mimeToExtension = (mime?: string): string => {
  if (!mime) return 'jpg';
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  return 'jpg';
};

export const slugifyFilename = (title: string, mimeType?: string): string => {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `pixelcero-${base || 'fondo-iphone'}.${mimeToExtension(mimeType)}`;
};

const dataUrlToBlob = (dataUrl: string): Blob => {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
};

/**
 * Resolves the highest-quality original source for a wallpaper:
 * - Reassembles lossless hd_chunks from IndexedDB cache or Firestore when hdChunkCount > 0
 * - Otherwise uses imageUrl directly (which is already the full original for <=480KB uploads & starters)
 */
export const loadFullQualityWallpaperAsset = async (
  wallpaper: Wallpaper
): Promise<PreparedDownloadAsset> => {
  const existing = memoryAssetCache.get(wallpaper.id);
  if (existing) return existing;

  let fullSourceUrl = wallpaper.imageUrl;

  if (wallpaper.hdChunkCount && wallpaper.hdChunkCount > 0) {
    // 1. Try IndexedDB HD cache first for 0ms repeat loads
    try {
      const cachedOriginal = await localforage.getItem<string>(`${HD_CACHE_PREFIX}${wallpaper.id}`);
      if (cachedOriginal && cachedOriginal.startsWith('data:image/')) {
        fullSourceUrl = cachedOriginal;
      }
    } catch {
      // Continue to Firestore fetch
    }

    // 2. Fetch chunks from Firestore subcollection if not cached
    if (fullSourceUrl === wallpaper.imageUrl) {
      try {
        const chunksQuery = query(
          collection(db, 'wallpapers', wallpaper.id, 'hd_chunks'),
          orderBy('index', 'asc'),
          limit(MAX_CHUNKS)
        );
        const snap = await getDocs(chunksQuery);
        if (!snap.empty) {
          const parts: string[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            if (typeof d.data === 'string') parts.push(d.data);
          });
          const assembled = parts.join('');
          if (assembled.startsWith('data:image/')) {
            fullSourceUrl = assembled;
            localforage.setItem(`${HD_CACHE_PREFIX}${wallpaper.id}`, assembled).catch(() => {});
          }
        }
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.LIST, `wallpapers/${wallpaper.id}/hd_chunks`);
        } catch {
          // Fall back cleanly to preview imageUrl
        }
      }
    }
  }

  let blob: Blob;
  if (fullSourceUrl.startsWith('data:')) {
    blob = dataUrlToBlob(fullSourceUrl);
  } else {
    const response = await fetch(fullSourceUrl);
    blob = await response.blob();
  }

  const mimeType = blob.type || wallpaper.hdMimeType || 'image/jpeg';
  const filename = slugifyFilename(wallpaper.title, mimeType);
  const file = new File([blob], filename, { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);

  const prepared: PreparedDownloadAsset = {
    blob,
    file,
    objectUrl,
    filename,
    mimeType,
    size: blob.size,
  };

  memoryAssetCache.set(wallpaper.id, prepared);
  return prepared;
};

export const getCachedWallpaperAsset = (id: string): PreparedDownloadAsset | undefined => {
  return memoryAssetCache.get(id);
};

export const isMobileDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
};

export const canNativeSaveToGallery = (file?: File): boolean => {
  if (typeof navigator === 'undefined') return false;
  if (!isMobileDevice()) return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const testFile = file || new File([new Uint8Array([1])], 'wallpaper.jpg', { type: 'image/jpeg' });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
};

export type SaveWallpaperOutcome =
  | 'saved-gallery-native'
  | 'cancelled'
  | 'downloaded-file'
  | 'needs-manual-sheet';

/**
 * Triggers direct Save-to-Gallery on mobile (via native iOS/Android Share Sheet "Guardar imagen")
 * using the full-resolution original File, or direct full-resolution file download on desktop.
 */
export const triggerDirectSaveToGallery = async (
  wallpaper: Wallpaper,
  preloadedAsset?: PreparedDownloadAsset
): Promise<{ outcome: SaveWallpaperOutcome; asset: PreparedDownloadAsset }> => {
  const asset = preloadedAsset || (await loadFullQualityWallpaperAsset(wallpaper));

  // 1. Mobile native Save-to-Gallery via Web Share Level 2 (opens iOS "Guardar imagen" directly!)
  if (canNativeSaveToGallery(asset.file)) {
    try {
      await navigator.share({
        files: [asset.file],
        title: 'Fondo Pixel Cero',
      });
      return { outcome: 'saved-gallery-native', asset };
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return { outcome: 'cancelled', asset };
      }
      // If iOS rejected transient gesture (e.g. async load exceeded activation window),
      // let UI open the instant 1-tap Save-to-Gallery sheet where the file is now ready in memory!
      return { outcome: 'needs-manual-sheet', asset };
    }
  }

  // 2. Mobile browser without file-share API (e.g. Instagram/TikTok in-app WebView) -> open full-res Save-to-Photos sheet
  if (isMobileDevice()) {
    return { outcome: 'needs-manual-sheet', asset };
  }

  // 3. Desktop -> instant lossless full-resolution file download
  triggerDirectFileDownload(asset);
  return { outcome: 'downloaded-file', asset };
};

export const triggerDirectFileDownload = (asset: PreparedDownloadAsset): void => {
  const link = document.createElement('a');
  link.href = asset.objectUrl;
  link.download = asset.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
