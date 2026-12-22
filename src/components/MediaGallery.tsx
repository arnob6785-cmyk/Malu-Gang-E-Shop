import React, { useMemo, useState } from 'react';
import { Film, Play } from 'lucide-react';
import { getVideoEmbedUrl } from '../lib/storage';
import { resolveListingImage } from '../lib/images';
import type { Listing, MediaItem } from '../types';

interface MediaGalleryProps {
  listing: Pick<Listing, 'title' | 'game' | 'imageKey' | 'imageUrl' | 'media'>;
}

export function MediaGallery({ listing }: MediaGalleryProps) {
  const galleryItems: MediaItem[] = useMemo(() => {
    const uploaded = listing.media ?? [];
    if (uploaded.length > 0) return uploaded;
    return [
      {
        url: resolveListingImage(listing),
        type: 'image',
        name: listing.title,
      },
    ];
  }, [listing]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  const safeIndex = activeIndex < galleryItems.length ? activeIndex : 0;
  const active = galleryItems[safeIndex];
  const embedUrl = active.type === 'video' ? getVideoEmbedUrl(active.url) : null;

  return (
    <div className="space-y-3">
      {/* Main Media Stage */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#13151A]">
        {active.type === 'video' ? (
          embedUrl ? (
            <iframe
              src={embedUrl}
              title={active.name || listing.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <video
              key={active.url}
              src={active.url}
              controls
              playsInline
              className="h-full w-full object-contain bg-[#0B0C0F]"
            />
          )
        ) : brokenUrls[active.url] ? (
          <div className="flex h-full w-full items-center justify-center bg-[#181B22] p-8">
            <span className="font-display text-xl text-[#9CA3AF]">{listing.game}</span>
          </div>
        ) : (
          <img
            src={active.url}
            alt={active.name || listing.title}
            referrerPolicy="no-referrer"
            onError={() =>
              setBrokenUrls((prev) => ({ ...prev, [active.url]: true }))
            }
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {/* Thumbnail Strip */}
      {galleryItems.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
          {galleryItems.map((item, idx) => {
            const isSelected = idx === safeIndex;
            const itemEmbed = item.type === 'video' ? getVideoEmbedUrl(item.url) : null;
            return (
              <button
                key={`${item.url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View ${item.type} ${idx + 1}`}
                className={`relative aspect-[4/3] overflow-hidden rounded-md border bg-[#13151A] transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-accent'
                    : 'border-white/10 opacity-75 hover:opacity-100 hover:border-white/25'
                }`}
              >
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : itemEmbed ? (
                  <div className="flex h-full w-full items-center justify-center bg-[#181B22] text-accent">
                    <Film className="h-5 w-5" />
                  </div>
                ) : (
                  <div className="relative h-full w-full bg-[#0B0C0F]">
                    <video
                      src={item.url}
                      muted
                      playsInline
                      className="h-full w-full object-cover opacity-80"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-[#F3F4F6]">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
