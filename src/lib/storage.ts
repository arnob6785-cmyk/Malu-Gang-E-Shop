import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { MediaItem } from '../types';
import { clampString } from './validators';
import {
  checkActionCooldown,
  isSafeSvgMarkup,
  isValidExternalHttpsUrl,
  sanitizeText,
} from './security';

export const MAX_MEDIA_ITEMS = 8;
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB raw input (auto-compressed before saving)
export const MAX_SVG_LOGO_BYTES = 180 * 1024; // 180 KB SVG vector logo
export const MAX_FREE_VIDEO_BYTES = 650 * 1024; // 650 KB short clip stored free in Firestore
export const MAX_VIDEO_BYTES = MAX_FREE_VIDEO_BYTES;

export const FSMEDIA_PREFIX = 'fsmedia://';

const resolvedMediaCache = new Map<string, string>();
const inFlightMediaCache = new Map<string, Promise<string | null>>();

export function isFsMediaUrl(url: string): boolean {
  return url.startsWith(FSMEDIA_PREFIX);
}

export function getFsMediaId(url: string): string | null {
  if (!isFsMediaUrl(url)) return null;
  const id = url.slice(FSMEDIA_PREFIX.length).trim();
  return /^[a-zA-Z0-9_-]+$/.test(id) ? id : null;
}

export function isAllowedMediaUrl(url: string): boolean {
  const clean = url.trim();
  return (
    isValidExternalHttpsUrl(clean) ||
    clean.startsWith('/src/assets/') ||
    clean.startsWith('/assets/') ||
    Boolean(getFsMediaId(clean))
  );
}

export function getCachedMediaUrl(url: string): string | null {
  if (!url) return null;
  if (!isFsMediaUrl(url)) return url;
  return resolvedMediaCache.get(url) ?? null;
}

export async function resolveMediaUrl(url: string): Promise<string | null> {
  if (!url) return null;
  if (!isFsMediaUrl(url)) return url;

  const cached = resolvedMediaCache.get(url);
  if (cached) return cached;

  const existingPromise = inFlightMediaCache.get(url);
  if (existingPromise) return existingPromise;

  const id = getFsMediaId(url);
  if (!id) return null;

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'media', id));
      if (!snap.exists()) return null;
      const dataUrl = snap.data()?.dataUrl;
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
        resolvedMediaCache.set(url, dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      inFlightMediaCache.delete(url);
    }
  })();

  inFlightMediaCache.set(url, promise);
  return promise;
}

/**
 * Marks uploaded media documents referenced by a listing as publicly readable
 * so buyers can view photos uploaded on seller submissions once approved.
 */
export async function markMediaPublic(urls: string[]): Promise<void> {
  const ids = Array.from(
    new Set(
      urls
        .map((u) => getFsMediaId(u))
        .filter((id): id is string => Boolean(id))
    )
  );
  await Promise.all(
    ids.map(async (id) => {
      try {
        await updateDoc(doc(db, 'media', id), { isPublic: true });
      } catch {
        // Ignore if doc is missing or already handled
      }
    })
  );
}

export function detectMediaType(file: File): 'image' | 'video' | null {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'svg'].includes(ext)) return 'image';
  if (['mp4', 'webm', 'mov', 'm4v'].includes(ext)) return 'video';
  return null;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'upload';
}

function estimateBase64Bytes(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  if (idx === -1) return dataUrl.length;
  const b64 = dataUrl.slice(idx + 1);
  return Math.max(1, Math.ceil((b64.length * 3) / 4));
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file.'));
    };
    img.src = objectUrl;
  });
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  preferredMime: 'image/webp' | 'image/jpeg' | 'image/png',
  quality: number
): { dataUrl: string; mimeType: 'image/webp' | 'image/jpeg' | 'image/png' } {
  const dataUrl = canvas.toDataURL(preferredMime, quality);
  if (dataUrl.startsWith(`data:${preferredMime};base64,`)) {
    return { dataUrl, mimeType: preferredMime };
  }
  // Browser fallback (e.g. older Safari without WebP encoder)
  const fallbackMime = preferredMime === 'image/webp' ? 'image/png' : 'image/jpeg';
  const fallbackUrl = canvas.toDataURL(fallbackMime, quality);
  return {
    dataUrl: fallbackUrl,
    mimeType: fallbackUrl.startsWith('data:image/png;base64,') ? 'image/png' : 'image/jpeg',
  };
}

async function compressImageToDataUrl(
  file: File,
  purpose: 'product' | 'logo'
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }> {
  const isSvg =
    file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

  if (isSvg) {
    if (purpose !== 'logo') {
      throw new Error('SVG files are only supported for the store logo. Please upload JPG, PNG, or WebP for products.');
    }
    if (file.size > MAX_SVG_LOGO_BYTES) {
      throw new Error('SVG logo is too large (max 180 KB). Please simplify the SVG or export it as a transparent PNG.');
    }
    const svgText = await file.text();
    if (!isSafeSvgMarkup(svgText)) {
      throw new Error('This SVG contains blocked scripts or active elements. Please upload a clean vector SVG or transparent PNG.');
    }
    const rawUrl = await readFileAsDataUrl(file);
    const commaIdx = rawUrl.indexOf(',');
    if (commaIdx === -1) throw new Error('Invalid SVG file.');
    const normalized = `data:image/svg+xml;base64,${rawUrl.slice(commaIdx + 1)}`;
    const sizeBytes = estimateBase64Bytes(normalized);
    if (normalized.length > 900000 || sizeBytes > 700000) {
      throw new Error('SVG logo exceeds the free storage limit. Please use a smaller SVG or PNG.');
    }
    return { dataUrl: normalized, mimeType: 'image/svg+xml', sizeBytes };
  }

  const img = await loadImageElement(file);
  const preserveAlpha =
    purpose === 'logo' || file.type === 'image/png' || file.type === 'image/webp';

  const dimSteps =
    purpose === 'logo'
      ? [720, 560, 420, 320]
      : [1280, 1080, 900, 720, 560];
  const qualitySteps = purpose === 'logo' ? [0.88, 0.78, 0.68, 0.58] : [0.82, 0.72, 0.62, 0.52, 0.44];
  const targetMaxBytes = purpose === 'logo' ? 240 * 1024 : 380 * 1024;
  const preferredMime: 'image/webp' | 'image/jpeg' = preserveAlpha ? 'image/webp' : 'image/jpeg';

  let best: { dataUrl: string; mimeType: string; sizeBytes: number } | null = null;

  for (const maxDim of dimSteps) {
    let width = img.naturalWidth || img.width || 800;
    let height = img.naturalHeight || img.height || 600;
    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not available in this browser.');
    if (!preserveAlpha) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualitySteps) {
      const encoded = encodeCanvas(canvas, preferredMime, quality);
      const sizeBytes = estimateBase64Bytes(encoded.dataUrl);
      best = { dataUrl: encoded.dataUrl, mimeType: encoded.mimeType, sizeBytes };
      if (sizeBytes <= targetMaxBytes && encoded.dataUrl.length <= 900000) {
        return best;
      }
    }
  }

  if (best && best.dataUrl.length <= 900000 && best.sizeBytes <= 700000) {
    return best;
  }

  throw new Error('Could not compress image small enough for free storage. Please try a smaller photo or paste an https:// image link.');
}

async function readVideoToDataUrl(
  file: File
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }> {
  const mimeType =
    file.type === 'video/webm' || file.name.toLowerCase().endsWith('.webm')
      ? 'video/webm'
      : file.type === 'video/mp4' || file.name.toLowerCase().endsWith('.mp4')
      ? 'video/mp4'
      : null;

  if (!mimeType || file.size > MAX_FREE_VIDEO_BYTES) {
    throw new Error(
      'Direct video file uploads on the free Firebase plan are limited to MP4/WebM clips under 650 KB. To keep your app 100% free (no upgrade needed), upload the video to YouTube (Unlisted or Public), Vimeo, or Streamable and paste the link below.'
    );
  }

  const rawUrl = await readFileAsDataUrl(file);
  const commaIdx = rawUrl.indexOf(',');
  if (commaIdx === -1) throw new Error('Could not process video file.');
  const normalized = `data:${mimeType};base64,${rawUrl.slice(commaIdx + 1)}`;
  const sizeBytes = estimateBase64Bytes(normalized);
  if (normalized.length > 920000 || sizeBytes > 700000) {
    throw new Error(
      'This video is too large for free Firestore storage. Upload it to YouTube (Unlisted or Public) or Vimeo for free and paste the link below.'
    );
  }
  return { dataUrl: normalized, mimeType, sizeBytes };
}

export async function uploadProductMedia(params: {
  file: File;
  userId: string;
  isPublic?: boolean;
  purpose?: 'product' | 'logo';
  onProgress?: (percent: number) => void;
}): Promise<MediaItem> {
  const { file, userId, isPublic = true, purpose = 'product', onProgress } = params;
  const mediaType = detectMediaType(file);
  if (!mediaType) {
    throw new Error('Unsupported file format. Upload JPG, PNG, WebP, GIF, or paste a video link.');
  }

  onProgress?.(15);

  let payload: { dataUrl: string; mimeType: string; sizeBytes: number };
  if (mediaType === 'image') {
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error(`${file.name} exceeds the 15 MB input limit.`);
    }
    payload = await compressImageToDataUrl(file, purpose);
  } else {
    payload = await readVideoToDataUrl(file);
  }

  onProgress?.(60);

  const mediaId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const refUrl = `${FSMEDIA_PREFIX}${mediaId}`;
  const cleanName =
    sanitizeText(clampString(file.name || (mediaType === 'image' ? 'photo' : 'video'), 120), 120) || 'media';

  if (checkActionCooldown(`upload_${userId}`, 600) > 0) {
    await new Promise((r) => setTimeout(r, 600));
  }

  try {
    await setDoc(doc(db, 'media', mediaId), {
      dataUrl: payload.dataUrl,
      mimeType: payload.mimeType,
      name: cleanName,
      sizeBytes: payload.sizeBytes,
      ownerUid: userId,
      isPublic: Boolean(isPublic),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'permission-denied') {
      throw new Error(
        'Upload denied. Make sure you are signed in with a verified email (and SVG logos require admin access).'
      );
    }
    throw new Error(
      err instanceof Error
        ? err.message
        : 'Could not save uploaded file. Please try again or paste an https:// link.'
    );
  }

  // Prime cache immediately so previews render with zero extra reads
  resolvedMediaCache.set(refUrl, payload.dataUrl);
  onProgress?.(100);

  return {
    url: refUrl,
    type: mediaType,
    name: cleanName,
  };
}

export function getVideoEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const watchId = url.searchParams.get('v');
      if (watchId && /^[a-zA-Z0-9_-]{6,20}$/.test(watchId)) {
        return `https://www.youtube.com/embed/${encodeURIComponent(watchId)}`;
      }
      const parts = url.pathname.split('/').filter(Boolean);
      if (
        (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') &&
        parts[1] &&
        /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])
      ) {
        return `https://www.youtube.com/embed/${encodeURIComponent(parts[1])}`;
      }
    }

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
      }
    }

    if (host === 'vimeo.com') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^\d{4,14}$/.test(id)) {
        return `https://player.vimeo.com/video/${encodeURIComponent(id)}`;
      }
    }

    if (host === 'streamable.com') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^[a-zA-Z0-9]{4,16}$/.test(id)) {
        return `https://streamable.com/e/${encodeURIComponent(id)}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizeMediaList(raw: unknown): MediaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).url === 'string'
    )
    .map((item) => ({
      url: String(item.url),
      type: item.type === 'video' ? ('video' as const) : ('image' as const),
      name: String(item.name ?? 'Media'),
    }))
    .filter((m) => isAllowedMediaUrl(m.url))
    .slice(0, MAX_MEDIA_ITEMS);
}
