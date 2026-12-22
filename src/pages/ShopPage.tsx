import React, { useMemo, useState } from 'react';
import { Search, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ListingCard } from '../components/ListingCard';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { CATEGORY_META, type AppRoute, type ListingCategory } from '../types';

interface ShopPageProps {
  initialCategory?: ListingCategory | 'all';
  onNavigate: (next: AppRoute) => void;
}

const FILTER_OPTIONS: { id: ListingCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Assets' },
  { id: 'game_ids', label: 'Game IDs' },
  { id: 'supercars', label: 'Supercars' },
  { id: 'xsuits', label: 'X-Suits' },
  { id: 'uc_gems', label: 'UC & Gems' },
  { id: 'popularity', label: 'Popularity' },
  { id: 'other', label: 'Other' },
];

type SortOption = 'newest' | 'price_asc' | 'price_desc';

export function ShopPage({ initialCategory = 'all', onNavigate }: ShopPageProps) {
  const { listings, listingsLoading, settings } = useApp();
  const [activeCategory, setActiveCategory] = useState<ListingCategory | 'all'>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings
      .filter((item) => {
        if (activeCategory !== 'all' && item.category !== activeCategory) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.game.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
      });
  }, [listings, activeCategory, searchQuery, sortBy]);

  const activeTitle =
    activeCategory === 'all' ? 'Marketplace' : CATEGORY_META[activeCategory].label;
  const activeDesc =
    activeCategory === 'all'
      ? 'Browse verified game IDs, supercars, X-Suits, top-up packs, popularity boosts, and custom collectibles.'
      : CATEGORY_META[activeCategory].description;

  const customReqHref = buildWhatsAppLink(
    settings.whatsappNumber,
    `Hello ${settings.storeName}, I'm looking for a specific ${activeTitle.toLowerCase()} item not listed yet.`
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-8 sm:py-12 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-line">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {activeTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted leading-relaxed">{activeDesc}</p>
        </div>

        <a
          href={customReqHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-on-whatsapp rounded-md hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 self-start md:self-auto"
          style={{ backgroundColor: 'var(--theme-whatsapp)' }}
        >
          <MessageCircle className="h-4 w-4" />
          Request Custom Item
        </a>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
          {FILTER_OPTIONS.map((opt) => {
            const active = activeCategory === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveCategory(opt.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-accent-bg text-on-accent'
                    : 'bg-panel text-ink-muted border border-line hover:text-ink hover:border-line-strong'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search game or item..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort listings"
            className="h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink focus:border-accent cursor-pointer"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="mb-6 text-xs text-ink-subtle font-mono tabular-nums">
        Showing {filtered.length} active {filtered.length === 1 ? 'listing' : 'listings'}
      </p>

      {listingsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="rounded-lg border border-line bg-panel overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-hover-tint" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-28 bg-hover-tint rounded" />
                <div className="h-5 w-4/5 bg-hover-tint rounded" />
                <div className="h-4 w-24 bg-hover-tint rounded mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              currencySymbol={settings.currencySymbol}
              onSelect={(id) => onNavigate({ view: 'product', listingId: id })}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-line bg-panel p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-ink">
            No matching listings found
          </h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-ink-muted">
            Try clearing your search or switching categories. You can also request a custom item via WhatsApp or list your own to sell.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-sm font-medium text-ink border border-line-strong rounded-md hover:bg-hover-tint cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'sell' })}
              className="px-4 py-2 text-sm font-semibold text-on-accent bg-accent-bg rounded-md hover:bg-accent-hover cursor-pointer"
            >
              Sell an Asset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
