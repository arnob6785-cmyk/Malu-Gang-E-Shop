import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';
import type { MediaItem } from '../types';
import { clampString } from './validators';

export const MAX_MEDIA_ITEMS = 8;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export function detectMediaType(file: File): 'image' | 'video' | null {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(ext)) return 'image';
  if (['mp4', 'webm', 'mov', 'm4v'].includes(ext)) return 'video';
  return null;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'upload';
}

export const FIREBASE_STORAGE_CONSOLE_URL =
  'https://console.firebase.google.com/project/erudite-verbena-4lhpf/storage';

async function compressImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.size < 350 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
          const outExt = outType === 'image/webp' ? 'webp' : 'jpg';
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.${outExt}`, { type: outType }));
        },
        file.type === 'image/png' ? 'image/webp' : 'image/jpeg',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function uploadProductMedia(params: {
  file: File;
  userId: string;
  onProgress?: (percent: number) => void;
}): Promise<MediaItem> {
  const { file, userId, onProgress } = params;
  const mediaType = detectMediaType(file);
  if (!mediaType) {
    throw new Error('Unsupported file format. Upload JPG, PNG, WebP, GIF, MP4, WebM, or MOV.');
  }

  const limit = mediaType === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (file.size > limit) {
    const label = mediaType === 'image' ? '10 MB' : '50 MB';
    throw new Error(`${file.name} exceeds the ${label} limit.`);
  }

  const uploadFile = mediaType === 'image' ? await compressImageForUpload(file) : file;
  const path = `media/${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${sanitizeFileName(uploadFile.name)}`;
  const storageRef = ref(storage, path);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, uploadFile, {
      contentType: uploadFile.type || (mediaType === 'image' ? 'image/jpeg' : 'video/mp4'),
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          onProgress?.(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        const code = (error as { code?: string }).code ?? '';
        if (
          code === 'storage/unknown' ||
          code === 'storage/bucket-not-found' ||
          code === 'storage/retry-limit-exceeded'
        ) {
          reject(
            new Error(
              'Firebase Storage is not set up on your project yet (or blocked by CORS). Open Firebase Console → Storage, click Get Started, and apply storage.rules — or paste any https:// image/video link below.'
            )
          );
          return;
        }
        if (code === 'storage/unauthorized') {
          reject(
            new Error(
              'Firebase Storage denied this upload. Verify your email and apply storage.rules in Firebase Console → Storage → Rules, or paste an https:// link below.'
            )
          );
          return;
        }
        reject(new Error(error.message || 'Upload failed. Please try again or paste a direct link.'));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            url: clampString(url, 600),
            type: mediaType,
            name: clampString(file.name, 120),
          });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Could not retrieve uploaded file URL.'));
        }
      }
    );
  });
}

export function getVideoEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const watchId = url.searchParams.get('v');
      if (watchId) return `https://www.youtube.com/embed/${encodeURIComponent(watchId)}`;
      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return `https://www.youtube.com/embed/${encodeURIComponent(parts[1])}`;
      }
    }

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }

    if (host === 'vimeo.com') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${encodeURIComponent(id)}`;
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
        Boolean(item) && typeof item === 'object' && typeof (item as Record<string, unknown>).url === 'string'
    )
    .map((item) => ({
      url: String(item.url),
      type: item.type === 'video' ? ('video' as const) : ('image' as const),
      name: String(item.name ?? 'Media'),
    }))
    .filter((m) => m.url.startsWith('https://') || m.url.startsWith('/src/assets/'))
    .slice(0, MAX_MEDIA_ITEMS);
}
