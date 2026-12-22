import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { SmartImage } from './SmartMedia';
import type { AppRoute } from '../types';

interface FooterProps {
  onNavigate: (next: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { settings, isAdmin } = useApp();
  const brandLabel = settings.storeName.trim() || 'your store';
  const waHref = buildWhatsAppLink(
    settings.whatsappNumber,
    `Hello ${brandLabel}, I have an inquiry about buying or selling gaming assets.`
  );

  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              {settings.logoUrl && (
                <span
                  className={`inline-flex h-8 items-center shrink-0 ${
                    settings.logoBox ? 'rounded bg-white px-1.5 py-0.5' : ''
                  }`}
                >
                  <SmartImage
                    src={settings.logoUrl}
                    alt={settings.storeName || 'Store logo'}
                    className={`${
                      settings.logoBox ? 'h-6' : 'h-8'
                    } w-auto max-w-[110px] object-contain`}
                  />
                </span>
              )}
              {settings.storeName.trim() && (
                <p className="font-display text-lg font-semibold text-store-name">
                  {settings.storeName}
                </p>
              )}
            </div>
            <p className="mt-3 max-w-sm text-sm text-ink-muted leading-relaxed">
              {settings.tagline}
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold text-on-whatsapp hover:opacity-90 transition-opacity"
              style={{ backgroundColor: 'var(--theme-whatsapp)' }}
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="font-medium text-ink mb-3">Categories</p>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'shop', category: 'game_ids' })}
              className="block text-ink-muted hover:text-ink cursor-pointer"
            >
              Game IDs
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'shop', category: 'supercars' })}
              className="block text-ink-muted hover:text-ink cursor-pointer"
            >
              Supercars
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'shop', category: 'xsuits' })}
              className="block text-ink-muted hover:text-ink cursor-pointer"
            >
              X-Suits
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'shop', category: 'uc_gems' })}
              className="block text-ink-muted hover:text-ink cursor-pointer"
            >
              UC & Gems
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'shop', category: 'popularity' })}
              className="block text-ink-muted hover:text-ink cursor-pointer"
            >
              Popularity
            </button>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="font-medium text-ink mb-3">Exchange</p>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'sell' })}
              className="block text-ink-muted hover:text-ink cursor-pointer"
            >
              Sell Your Item
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'orders' })}
              className="block text-ink-muted hover:text-ink cursor-pointer"
            >
              Track My Orders
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate({ view: 'admin' })}
                className="block text-accent hover:text-accent-hover cursor-pointer"
              >
                Admin Console
              </button>
            )}
            <p className="pt-2 text-xs text-ink-subtle">{settings.supportEmail}</p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-subtle">
          <span>
            © {new Date().getFullYear()}
            {settings.storeName.trim() ? ` ${settings.storeName}.` : ''} All rights reserved.
          </span>
          <span>Verified escrow · Direct WhatsApp support</span>
        </div>
      </div>
    </footer>
  );
}
