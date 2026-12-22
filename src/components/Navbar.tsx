import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SmartImage } from './SmartMedia';
import type { AppRoute } from '../types';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (next: AppRoute) => void;
}

export function Navbar({ route, onNavigate }: NavbarProps) {
  const { user, isAdmin, settings, signIn, logOut } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; target: AppRoute; active: boolean }[] = [
    { label: 'Home', target: { view: 'home' }, active: route.view === 'home' },
    {
      label: 'Marketplace',
      target: { view: 'shop', category: 'all' },
      active: route.view === 'shop' || route.view === 'product',
    },
    { label: 'Sell Item', target: { view: 'sell' }, active: route.view === 'sell' },
    { label: 'My Orders', target: { view: 'orders' }, active: route.view === 'orders' },
  ];

  if (isAdmin) {
    navItems.push({ label: 'Admin', target: { view: 'admin' }, active: route.view === 'admin' });
  }

  const handleNav = (target: AppRoute) => {
    onNavigate(target);
    setMobileOpen(false);
  };

  return (
    <header
      className="sticky top-0 z-40 border-b border-line backdrop-blur-md"
      style={{ backgroundColor: 'color-mix(in srgb, var(--theme-bg) 92%, transparent)' }}
    >
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8">
        {/* Zone 1: Logo + Single-line brand */}
        <button
          type="button"
          onClick={() => handleNav({ view: 'home' })}
          className="flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 cursor-pointer group min-w-0"
        >
          {settings.logoUrl ? (
            <span
              className={`inline-flex h-8 sm:h-9 items-center shrink-0 ${
                settings.logoBox ? 'rounded bg-white px-1.5 py-0.5' : ''
              }`}
            >
              <SmartImage
                src={settings.logoUrl}
                alt={settings.storeName || 'Store logo'}
                className={`${
                  settings.logoBox ? 'h-6 sm:h-7' : 'h-8 sm:h-9'
                } w-auto max-w-[110px] sm:max-w-[130px] object-contain`}
              />
            </span>
          ) : null}
          {settings.storeName.trim() ? (
            <span
              className="font-display text-base sm:text-lg font-semibold tracking-tight group-hover:opacity-85 transition-opacity truncate max-w-[180px] sm:max-w-none text-store-name"
            >
              {settings.storeName}
            </span>
          ) : null}
        </button>

        {/* Zone 2: 4–5 clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.target)}
              className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                item.active ? 'text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {item.label}
              {item.active && (
                <span
                  className="absolute inset-x-0 -bottom-[19px] h-px bg-accent-bg"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => void logOut()}
              className="px-4 py-2 text-xs font-medium border border-line-strong text-ink rounded-md hover:bg-hover-tint transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={`Signed in as ${user.email ?? 'User'}`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="px-4 py-2 text-xs font-semibold bg-accent-bg text-on-accent rounded-md hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-hover-tint cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="md:hidden border-t border-line bg-canvas px-5 py-4 space-y-2"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.target)}
              className={`block w-full text-left py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                item.active ? 'text-accent' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-line">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void logOut();
                }}
                className="w-full py-2.5 text-sm font-medium border border-line-strong text-ink rounded-md hover:bg-hover-tint cursor-pointer"
              >
                Sign Out ({user.email?.split('@')[0]})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signIn();
                }}
                className="w-full py-2.5 text-sm font-semibold bg-accent-bg text-on-accent rounded-md hover:bg-accent-hover cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
