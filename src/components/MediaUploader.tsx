import React, { useRef, useState } from 'react';
import { Upload, Trash2, Link2, Film, Image as ImageIcon, Star } from 'lucide-react';
import {
  getVideoEmbedUrl,
  MAX_MEDIA_ITEMS,
  uploadProductMedia,
} from '../lib/storage';
import { clampString } from '../lib/validators';
import { SmartImage, SmartVideo } from './SmartMedia';
import type { MediaItem } from '../types';

interface MediaUploaderProps {
  items: MediaItem[];
  onChange: (next: MediaItem[]) => void;
  userId?: string | null;
  isPublic?: boolean;
  onRequireAuth?: () => Promise<void>;
  label?: string;
}

interface UploadProgress {
  id: string;
  name: string;
  percent: number;
}

export function MediaUploader({
  items,
  onChange,
  userId,
  isPublic = true,
  onRequireAuth,
  label = 'Photos & Videos',
}: MediaUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkType, setLinkType] = useState<'image' | 'video'>('image');

  const remaining = MAX_MEDIA_ITEMS - items.length;

  const processFiles = async (fileList: FileList | File[]) => {
    setErrorMsg('');
    if (!userId) {
      if (onRequireAuth) await onRequireAuth();
      setErrorMsg('Please sign in first to upload photos or videos.');
      return;
    }

    const files = Array.from(fileList).slice(0, remaining);
    if (files.length === 0) {
      setErrorMsg(`Maximum ${MAX_MEDIA_ITEMS} photos and videos allowed.`);
      return;
    }

    const nextItems = [...items];
    for (const file of files) {
      const tempId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setUploads((prev) => [...prev, { id: tempId, name: file.name, percent: 0 }]);

      try {
        const uploaded = await uploadProductMedia({
          file,
          userId,
          isPublic,
          purpose: 'product',
          onProgress: (percent) => {
            setUploads((prev) =>
              prev.map((u) => (u.id === tempId ? { ...u, percent } : u))
            );
          },
        });
        nextItems.push(uploaded);
        onChange([...nextItems]);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
      } finally {
        setUploads((prev) => prev.filter((u) => u.id !== tempId));
      }
    }
  };

  const handleAddLink = () => {
    setErrorMsg('');
    const trimmed = linkUrl.trim();
    if (!trimmed) return;
    if (remaining <= 0) {
      setErrorMsg(`Maximum ${MAX_MEDIA_ITEMS} photos and videos allowed.`);
      return;
    }
    if (!trimmed.startsWith('https://')) {
      setErrorMsg('Media link must start with https://');
      return;
    }

    const inferredType: 'image' | 'video' =
      linkType === 'video' ||
      Boolean(getVideoEmbedUrl(trimmed)) ||
      /\.(mp4|webm|mov|m4v)(\?|$)/i.test(trimmed)
        ? 'video'
        : 'image';

    const labelName =
      inferredType === 'video'
        ? getVideoEmbedUrl(trimmed)
          ? 'Video showcase'
          : 'Product video'
        : 'Product photo';

    onChange([
      ...items,
      {
        url: clampString(trimmed, 600),
        type: inferredType,
        name: labelName,
      },
    ]);
    setLinkUrl('');
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, idx) => idx !== index));
  };

  const handleSetCover = (index: number) => {
    if (index === 0) return;
    const picked = items[index];
    const rest = items.filter((_, idx) => idx !== index);
    onChange([picked, ...rest]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs text-ink-muted">{label}</label>
        <span className="text-xs font-mono tabular-nums text-ink-subtle">
          {items.length} / {MAX_MEDIA_ITEMS}
        </span>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length > 0) {
            void processFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-md border border-dashed p-4 sm:p-5 text-center transition-colors ${
          dragging
            ? 'border-accent bg-accent-bg/10'
            : 'border-line-strong bg-input hover:border-accent/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void processFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <Upload className="mx-auto h-5 w-5 text-accent" />
        <p className="mt-2 text-sm text-ink">
          Drag and drop photos or videos, or{' '}
          <button
            type="button"
            disabled={remaining <= 0}
            onClick={() => fileInputRef.current?.click()}
            className="text-accent underline underline-offset-2 hover:text-accent-hover disabled:opacity-40 cursor-pointer"
          >
            browse files
          </button>
        </p>
        <p className="mt-1 text-xs text-ink-subtle">
          Free photo upload (JPG, PNG, WebP · auto-compressed) · Videos: short MP4/WebM under 650 KB or paste a YouTube / Vimeo link below
        </p>
      </div>

      {/* Paste URL alternative (supports direct images, MP4, YouTube, Vimeo) */}
      <div className="flex flex-col sm:flex-row gap-2">
        <select
          value={linkType}
          onChange={(e) => setLinkType(e.target.value as 'image' | 'video')}
          aria-label="Link media type"
          className="h-10 sm:h-9 px-2.5 text-xs bg-input border border-line-strong rounded-md text-ink focus:border-accent sm:w-28 cursor-pointer"
        >
          <option value="image">Photo URL</option>
          <option value="video">Video URL</option>
        </select>
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-subtle" />
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddLink();
              }
            }}
            placeholder="Or paste free YouTube, Shorts, Vimeo, Streamable, or https:// image/video link"
            className="w-full h-10 sm:h-9 pl-8 pr-3 text-xs bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
          />
        </div>
        <button
          type="button"
          onClick={handleAddLink}
          disabled={remaining <= 0 || !linkUrl.trim()}
          className="h-10 sm:h-9 px-3.5 text-xs font-medium text-accent border border-accent/40 rounded-md hover:bg-accent-bg/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          Add Link
        </button>
      </div>

      {/* Active upload progress bars */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((u) => (
            <div key={u.id} className="rounded-md bg-input border border-line p-2.5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="truncate text-ink-soft pr-2">{u.name}</span>
                <span className="font-mono tabular-nums text-accent">{u.percent}%</span>
              </div>
              <div className="h-1 w-full rounded bg-hover-tint overflow-hidden">
                <div
                  className="h-full bg-accent-bg transition-all duration-150"
                  style={{ width: `${u.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-md border border-[var(--status-rose)]/35 bg-[var(--status-rose)]/10 p-3 text-xs text-[var(--status-rose)] leading-relaxed">
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Uploaded Media Previews */}
      {items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {items.map((media, idx) => {
            const embed = media.type === 'video' ? getVideoEmbedUrl(media.url) : null;
            return (
              <div
                key={`${media.url}-${idx}`}
                className="group relative rounded-md overflow-hidden border border-line-strong bg-input"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-panel">
                  {media.type === 'image' ? (
                    <SmartImage
                      src={media.url}
                      alt={media.name}
                      className="h-full w-full object-cover"
                    />
                  ) : embed ? (
                    <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center bg-panel">
                      <Film className="h-5 w-5 text-accent" />
                      <span className="mt-1 text-[11px] text-ink-muted truncate w-full">
                        Video link
                      </span>
                    </div>
                  ) : (
                    <SmartVideo
                      src={media.url}
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-1 px-2 py-1.5 border-t border-line text-[11px]">
                  <span className="inline-flex items-center gap-1 text-ink-muted truncate">
                    {media.type === 'video' ? (
                      <Film className="h-3 w-3 shrink-0 text-accent" />
                    ) : (
                      <ImageIcon className="h-3 w-3 shrink-0" />
                    )}
                    {idx === 0 && media.type === 'image' ? 'Cover' : media.type === 'video' ? 'Video' : 'Photo'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {media.type === 'image' && idx !== 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetCover(idx)}
                        title="Set as cover photo"
                        aria-label="Set as cover photo"
                        className="text-ink-muted hover:text-accent cursor-pointer p-0.5"
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      title="Remove media"
                      aria-label="Remove media"
                      className="text-ink-muted hover:text-[var(--status-rose)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
