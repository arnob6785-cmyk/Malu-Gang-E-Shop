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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F3F4F6]">
            {activeTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9CA3AF] leading-relaxed">{activeDesc}</p>
        </div>

        <a
          href={customReqHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#052E16] rounded-md hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 self-start md:self-auto"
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
                    ? 'bg-accent text-[#0B0C0F]'
                    : 'bg-[#13151A] text-[#9CA3AF] border border-white/[0.07] hover:text-[#F3F4F6] hover:border-white/20'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search game or item..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-[#13151A] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-accent"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort listings"
            className="h-10 px-3 text-sm bg-[#13151A] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent cursor-pointer"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="mb-6 text-xs text-[#6B7280] font-mono tabular-nums">
        Showing {filtered.length} active {filtered.length === 1 ? 'listing' : 'listings'}
      </p>

      {listingsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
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
        <div className="rounded-lg border border-white/[0.08] bg-[#13151A] p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#F3F4F6]">
            No matching listings found
          </h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-[#9CA3AF]">
            Try clearing your search or switching categories. You can also request a custom item via WhatsApp or list your own to sell.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-sm font-medium text-[#F3F4F6] border border-white/15 rounded-md hover:border-white/30 cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'sell' })}
              className="px-4 py-2 text-sm font-semibold text-[#0B0C0F] bg-accent rounded-md hover:bg-accent-hover cursor-pointer"
            >
              Sell an Asset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
