import React from 'react';
import { ArrowRight, MessageCircle, ShieldCheck, Zap, Clock, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGE_MAP } from '../lib/images';
import { getVideoEmbedUrl } from '../lib/storage';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { CATEGORY_META, type AppRoute, type ListingCategory } from '../types';
import { ListingCard } from '../components/ListingCard';

interface HomePageProps {
  onNavigate: (next: AppRoute) => void;
}

const SHOWCASE_CATEGORIES: ListingCategory[] = [
  'game_ids',
  'supercars',
  'xsuits',
  'uc_gems',
  'popularity',
  'other',
];

export function HomePage({ onNavigate }: HomePageProps) {
  const { settings, listings, listingsLoading, isAdmin } = useApp();

  const featuredListings = listings
    .filter((l) => l.featured)
    .slice(0, 6);
  const displayListings = featuredListings.length > 0 ? featuredListings : listings.slice(0, 6);

  const conciergeHref = buildWhatsAppLink(
    settings.whatsappNumber,
    `Hello${settings.storeName.trim() ? ` ${settings.storeName}` : ''}, I'd like help buying or selling a gaming asset.`
  );

  const showcaseVideoUrl = settings.showcaseVideoUrl?.trim() ?? '';
  const showcaseEmbedUrl = showcaseVideoUrl ? getVideoEmbedUrl(showcaseVideoUrl) : null;

  return (
    <div>
      {/* 1. Hero Vault Showcase */}
      <section className="relative border-b border-white/[0.08] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={IMAGE_MAP.vault}
            alt="Malu Gang Vault luxury gaming showroom"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0C0F] via-[#0B0C0F]/80 to-[#0B0C0F]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0F] via-transparent to-[#0B0C0F]/30" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-24 lg:py-36">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--theme-accent)' }}>
              {settings.heroKicker}
            </p>
            <h1
              className="mt-4 font-display font-semibold tracking-tight text-balance"
              style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)', lineHeight: 1.08, color: 'var(--theme-text)' }}
            >
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg text-[#D1D5DB] leading-relaxed">
              {settings.heroSubtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'shop', category: 'all' })}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0B0C0F] rounded-md hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: 'var(--theme-accent)' }}
              >
                {settings.heroPrimaryCta}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'sell' })}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium border border-white/20 rounded-md bg-[#0B0C0F]/40 hover:border-white/40 transition-colors cursor-pointer whitespace-nowrap"
                style={{ color: 'var(--theme-text)' }}
              >
                {settings.heroSecondaryCta}
              </button>
            </div>
          </div>
        </div>

        {/* Full-width 4-column trust strip */}
        <div className="relative border-t border-white/[0.08] bg-[#0B0C0F]/85 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
            <div className="py-5 pr-4 flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" style={{ color: 'var(--theme-accent)' }} />
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--theme-text)' }}>Escrow Verification</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">Manual bind & ownership checks</p>
              </div>
            </div>
            <div className="py-5 lg:px-6 flex items-start gap-3">
              <Zap className="h-4 w-4 mt-0.5 shrink-0" style={{ color: 'var(--theme-accent)' }} />
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--theme-text)' }}>Direct UID Top-Ups</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">UC, gems & popularity without login</p>
              </div>
            </div>
            <div className="py-5 lg:px-6 pr-4 flex items-start gap-3">
              <MessageCircle className="h-4 w-4 mt-0.5 shrink-0" style={{ color: 'var(--theme-whatsapp)' }} />
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--theme-text)' }}>WhatsApp Concierge</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">Order directly or track in-app</p>
              </div>
            </div>
            <div className="py-5 lg:pl-6 flex items-start gap-3">
              <Clock className="h-4 w-4 mt-0.5 shrink-0" style={{ color: 'var(--theme-accent)' }} />
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--theme-text)' }}>Seller Payout Desk</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">Submit items in under 2 minutes</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Signature Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-balance" style={{ color: 'var(--theme-text)' }}>
              {settings.categoriesHeading}
            </h2>
            <p className="mt-2 text-sm text-[#9CA3AF]">
              {settings.categoriesSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'shop', category: 'all' })}
            className="text-sm font-medium hover:opacity-80 transition-opacity inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ color: 'var(--theme-accent)' }}
          >
            View all listings
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SHOWCASE_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const count = listings.filter((l) => l.category === cat).length;

            if (cat === 'other') {
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onNavigate({ view: 'shop', category: cat })}
                  className="group text-left flex flex-col justify-between bg-[#13151A] border border-white/[0.08] rounded-lg p-6 sm:p-7 min-h-[220px] sm:min-h-[260px] hover:border-accent/50 transition-all cursor-pointer"
                >
                  <div>
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/10 text-accent mb-5 sm:mb-6">
                      <Layers className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#F3F4F6] group-hover:text-accent transition-colors">
                      {meta.label}
                    </h3>
                    <p className="mt-2 text-sm text-[#9CA3AF] leading-relaxed">
                      {meta.description}
                    </p>
                  </div>
                  <div className="pt-6 mt-6 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#9CA3AF]">
                    <span className="font-mono tabular-nums">
                      {count} active {count === 1 ? 'listing' : 'listings'}
                    </span>
                    <span className="text-accent inline-flex items-center gap-1">
                      Browse <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            }

            return (
              <button
                key={cat}
                type="button"
                onClick={() => onNavigate({ view: 'shop', category: cat })}
                className="group relative text-left rounded-lg overflow-hidden border border-white/[0.08] bg-[#13151A] aspect-[4/3] cursor-pointer hover:border-accent/50 transition-colors"
              >
                <img
                  src={IMAGE_MAP[meta.imageKey]}
                  alt={meta.label}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0F]/95 via-[#0B0C0F]/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#F3F4F6] group-hover:text-accent transition-colors">
                        {meta.label}
                      </h3>
                      <p className="mt-1 text-xs text-[#D1D5DB] line-clamp-2 max-w-[260px]">
                        {meta.description}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-accent whitespace-nowrap shrink-0">
                      {count} live
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Collection (Live Firestore Catalog) */}
      <section className="border-t border-white/[0.08]" style={{ backgroundColor: 'color-mix(in srgb, var(--theme-surface) 60%, var(--theme-bg))' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-balance" style={{ color: 'var(--theme-text)' }}>
                {settings.featuredHeading}
              </h2>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                {settings.featuredSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'shop', category: 'all' })}
              className="text-sm font-medium hover:opacity-80 transition-opacity inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--theme-accent)' }}
            >
              Open full catalog
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {listingsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="rounded-lg border border-white/[0.07] bg-[#13151A] overflow-hidden animate-pulse">
                  <div className="aspect-[4/3] bg-white/[0.04]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-28 bg-white/[0.06] rounded" />
                    <div className="h-5 w-4/5 bg-white/[0.08] rounded" />
                    <div className="h-4 w-24 bg-white/[0.06] rounded mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayListings.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayListings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  currencySymbol={settings.currencySymbol}
                  onSelect={(id) => onNavigate({ view: 'product', listingId: id })}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-white/[0.08] p-10 text-center" style={{ backgroundColor: 'var(--theme-surface)' }}>
              <h3 className="font-display text-xl font-semibold" style={{ color: 'var(--theme-text)' }}>
                The vault catalog is ready to launch
              </h3>
              <p className="mt-2 max-w-md mx-auto text-sm text-[#9CA3AF]">
                {isAdmin
                  ? 'Open the Admin Console to add your first listing or load the starter showcase in one click.'
                  : 'New verified listings are being added. Chat with our WhatsApp desk for custom requests or submit an item to sell.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'admin' })}
                    className="px-5 py-2.5 text-sm font-semibold text-[#0B0C0F] rounded-md hover:opacity-90 transition-opacity cursor-pointer"
                    style={{ backgroundColor: 'var(--theme-accent)' }}
                  >
                    Open Admin Console
                  </button>
                ) : (
                  <a
                    href={conciergeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#052E16] rounded-md hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: 'var(--theme-whatsapp)' }}
                  >
                    <MessageCircle className="h-4 w-4" />
                    Chat on WhatsApp
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Conditional Admin Showcase Video (only shown when a video is configured) */}
      {showcaseVideoUrl && (
        <section className="border-t border-white/[0.08]">
          <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20">
            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-white/[0.1] bg-black shadow-2xl">
              {showcaseEmbedUrl ? (
                <iframe
                  src={showcaseEmbedUrl}
                  title={settings.showcaseVideoTitle || 'Showcase video'}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <video
                  key={showcaseVideoUrl}
                  src={showcaseVideoUrl}
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                />
              )}

              {(settings.showcaseVideoTitle.trim() || settings.showcaseVideoSubtitle.trim()) && (
                <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 via-black/45 to-transparent p-5 sm:p-8 lg:p-10">
                  {settings.showcaseVideoTitle.trim() && (
                    <h2
                      className="font-display text-xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-balance drop-shadow"
                      style={{ color: 'var(--theme-text)' }}
                    >
                      {settings.showcaseVideoTitle}
                    </h2>
                  )}
                  {settings.showcaseVideoSubtitle.trim() && (
                    <p className="mt-2 max-w-2xl text-xs sm:text-sm lg:text-base text-[#E5E7EB] leading-relaxed drop-shadow">
                      {settings.showcaseVideoSubtitle}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 5. Exchange Process & Direct WhatsApp */}
      <section className="border-t border-white/[0.08]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-4">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-balance" style={{ color: 'var(--theme-text)' }}>
                {settings.processHeading}
              </h2>
              <p className="mt-3 text-sm text-[#9CA3AF] leading-relaxed">
                {settings.processSubtitle}
              </p>
              <a
                href={conciergeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#052E16] rounded-md hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'var(--theme-whatsapp)' }}
              >
                <MessageCircle className="h-4 w-4" />
                Speak with Escrow Desk
              </a>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-8 lg:pl-6">
              <div className="border-t border-white/10 pt-5">
                <p className="font-mono text-xs text-accent">01</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F3F4F6]">Select or submit</h3>
                <p className="mt-2 text-sm text-[#9CA3AF] leading-relaxed">
                  Choose any verified listing to order in-app or on WhatsApp, or submit your own account or item to sell.
                </p>
              </div>
              <div className="border-t border-white/10 pt-5">
                <p className="font-mono text-xs text-accent">02</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F3F4F6]">Escrow verification</h3>
                <p className="mt-2 text-sm text-[#9CA3AF] leading-relaxed">
                  Our team confirms UID accuracy, stock availability, clean account binds, and payment proof before transfer.
                </p>
              </div>
              <div className="border-t border-white/10 pt-5">
                <p className="font-mono text-xs text-accent">03</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F3F4F6]">Confirmed handover</h3>
                <p className="mt-2 text-sm text-[#9CA3AF] leading-relaxed">
                  Assets and top-ups are delivered promptly with order status updates tracked inside your account.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
