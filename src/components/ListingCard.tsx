import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORY_META, type Listing } from '../types';
import { resolveListingImage } from '../lib/images';
import { formatMoney } from '../lib/validators';

interface ListingCardProps {
  listing: Listing;
  currencySymbol: string;
  onSelect: (id: string) => void;
}

export function ListingCard({ listing, currencySymbol, onSelect }: ListingCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = resolveListingImage(listing);
  const categoryLabel = CATEGORY_META[listing.category]?.label ?? 'Asset';
  const hasVideo = listing.media.some((m) => m.type === 'video');

  return (
    <button
      type="button"
      onClick={() => onSelect(listing.id)}
      className="group text-left flex flex-col bg-[#13151A] border border-white/[0.07] rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-accent/40 cursor-pointer"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#181B22]">
        {!imgFailed ? (
          <img
            src={src}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#181B22] to-[#0B0C0F] p-6 text-center">
            <span className="font-display text-base text-[#9CA3AF]">{listing.game}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C0F]/60 via-transparent to-transparent" />
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
          <span>{categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{listing.game}</span>
          {hasVideo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-accent">Video</span>
            </>
          )}
        </div>

        <h3 className="mt-2 font-display text-base font-semibold leading-snug text-[#F3F4F6] line-clamp-2 group-hover:text-accent transition-colors">
          {listing.title}
        </h3>

        <div className="mt-auto pt-4 sm:pt-5 flex items-center justify-between border-t border-white/[0.06]">
          <div>
            <p className="font-mono tabular-nums text-base font-semibold text-[#F3F4F6]">
              {formatMoney(listing.price, currencySymbol)}
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {listing.stock > 0 ? `${listing.stock} available · ${listing.deliveryTime}` : 'Out of stock'}
            </p>
          </div>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#9CA3AF] group-hover:border-accent group-hover:text-accent transition-colors">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </button>
  );
}
