import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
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
      className="sticky top-0 z-40 border-b border-white/[0.08] backdrop-blur-md"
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
            <span className="inline-flex h-8 sm:h-9 items-center rounded bg-white px-1.5 py-0.5 shrink-0">
              <img
                src={settings.logoUrl}
                alt={settings.storeName || 'Store logo'}
                referrerPolicy="no-referrer"
                className="h-6 sm:h-7 w-auto max-w-[96px] sm:max-w-[110px] object-contain"
              />
            </span>
          ) : null}
          {settings.storeName.trim() ? (
            <span
              className="font-display text-base sm:text-lg font-semibold tracking-tight group-hover:opacity-85 transition-opacity truncate max-w-[180px] sm:max-w-none"
              style={{ color: 'var(--theme-store-name)' }}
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
                item.active ? '' : 'text-[#9CA3AF] hover:text-white'
              }`}
              style={item.active ? { color: 'var(--theme-text)' } : undefined}
            >
              {item.label}
              {item.active && (
                <span
                  className="absolute inset-x-0 -bottom-[19px] h-px"
                  style={{ backgroundColor: 'var(--theme-accent)' }}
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
              className="px-4 py-2 text-xs font-medium border border-white/15 rounded-md hover:border-white/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: 'var(--theme-text)' }}
              title={`Signed in as ${user.email ?? 'User'}`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="px-4 py-2 text-xs font-semibold text-[#0B0C0F] rounded-md hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--theme-accent)' }}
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
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-white/5 cursor-pointer"
          style={{ color: 'var(--theme-text)' }}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="md:hidden border-t border-white/[0.08] px-5 py-4 space-y-2"
          style={{ backgroundColor: 'var(--theme-bg)' }}
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.target)}
              className="block w-full text-left py-2.5 text-sm font-medium transition-colors cursor-pointer"
              style={{ color: item.active ? 'var(--theme-accent)' : '#D1D5DB' }}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-white/[0.08]">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void logOut();
                }}
                className="w-full py-2.5 text-sm font-medium border border-white/15 rounded-md cursor-pointer"
                style={{ color: 'var(--theme-text)' }}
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
                className="w-full py-2.5 text-sm font-semibold text-[#0B0C0F] rounded-md cursor-pointer"
                style={{ backgroundColor: 'var(--theme-accent)' }}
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
