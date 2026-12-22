import React, { useRef, useState } from 'react';
import { Upload, Trash2, Link2, Film, Image as ImageIcon, Star } from 'lucide-react';
import {
  FIREBASE_STORAGE_CONSOLE_URL,
  getVideoEmbedUrl,
  MAX_MEDIA_ITEMS,
  uploadProductMedia,
} from '../lib/storage';
import { clampString } from '../lib/validators';
import type { MediaItem } from '../types';

interface MediaUploaderProps {
  items: MediaItem[];
  onChange: (next: MediaItem[]) => void;
  userId?: string | null;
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
        <label className="block text-xs text-[#9CA3AF]">{label}</label>
        <span className="text-xs font-mono tabular-nums text-[#6B7280]">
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
            ? 'border-accent bg-accent/5'
            : 'border-white/15 bg-[#0B0C0F] hover:border-white/25'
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
        <p className="mt-2 text-sm text-[#F3F4F6]">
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
        <p className="mt-1 text-xs text-[#6B7280]">
          Images up to 10 MB (auto-optimized) · Videos up to 50 MB (MP4, WebM, MOV)
        </p>
      </div>

      {/* Paste URL alternative (supports direct images, MP4, YouTube, Vimeo) */}
      <div className="flex flex-col sm:flex-row gap-2">
        <select
          value={linkType}
          onChange={(e) => setLinkType(e.target.value as 'image' | 'video')}
          aria-label="Link media type"
          className="h-10 sm:h-9 px-2.5 text-xs bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent sm:w-28 cursor-pointer"
        >
          <option value="image">Photo URL</option>
          <option value="video">Video URL</option>
        </select>
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B7280]" />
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
            placeholder="Or paste https:// image, MP4, YouTube, or Vimeo link"
            className="w-full h-10 sm:h-9 pl-8 pr-3 text-xs bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-accent"
          />
        </div>
        <button
          type="button"
          onClick={handleAddLink}
          disabled={remaining <= 0 || !linkUrl.trim()}
          className="h-10 sm:h-9 px-3.5 text-xs font-medium text-accent border border-accent/40 rounded-md hover:bg-accent/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          Add Link
        </button>
      </div>

      {/* Active upload progress bars */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((u) => (
            <div key={u.id} className="rounded-md bg-[#0B0C0F] border border-white/[0.08] p-2.5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="truncate text-[#D1D5DB] pr-2">{u.name}</span>
                <span className="font-mono tabular-nums text-accent">{u.percent}%</span>
              </div>
              <div className="h-1 w-full rounded bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-150"
                  style={{ width: `${u.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 leading-relaxed space-y-1.5">
          <p>{errorMsg}</p>
          {errorMsg.includes('Firebase Storage') && (
            <a
              href={FIREBASE_STORAGE_CONSOLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
            >
              Open Firebase Storage Console →
            </a>
          )}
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
                className="group relative rounded-md overflow-hidden border border-white/10 bg-[#0B0C0F]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#181B22]">
                  {media.type === 'image' ? (
                    <img
                      src={media.url}
                      alt={media.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : embed ? (
                    <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center bg-[#13151A]">
                      <Film className="h-5 w-5 text-accent" />
                      <span className="mt-1 text-[11px] text-[#9CA3AF] truncate w-full">
                        Video link
                      </span>
                    </div>
                  ) : (
                    <video
                      src={media.url}
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-1 px-2 py-1.5 border-t border-white/[0.06] text-[11px]">
                  <span className="inline-flex items-center gap-1 text-[#9CA3AF] truncate">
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
                        className="text-[#9CA3AF] hover:text-accent cursor-pointer p-0.5"
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      title="Remove media"
                      aria-label="Remove media"
                      className="text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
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
