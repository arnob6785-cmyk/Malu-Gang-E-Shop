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
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0C0F]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav({ view: 'home' })}
          className="font-display text-lg font-semibold tracking-tight text-[#F3F4F6] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#D4AF37] transition-colors"
        >
          {settings.storeName}
        </button>

        {/* Zone 2: 4–5 clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.target)}
              className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                item.active
                  ? 'text-[#F3F4F6]'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              {item.label}
              {item.active && (
                <span className="absolute inset-x-0 -bottom-[19px] h-px bg-[#D4AF37]" />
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
              className="px-4 py-2 text-xs font-medium text-[#F3F4F6] border border-white/15 rounded-md hover:border-[#D4AF37]/60 hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={`Signed in as ${user.email ?? 'User'}`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="px-4 py-2 text-xs font-semibold text-[#0B0C0F] bg-[#D4AF37] rounded-md hover:bg-[#E5C55B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-md text-[#F3F4F6] hover:bg-white/5 cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0B0C0F] px-5 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.target)}
              className={`block w-full text-left py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                item.active ? 'text-[#D4AF37]' : 'text-[#D1D5DB]'
              }`}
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
                className="w-full py-2.5 text-sm font-medium text-[#F3F4F6] border border-white/15 rounded-md cursor-pointer"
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
                className="w-full py-2.5 text-sm font-semibold text-[#0B0C0F] bg-[#D4AF37] rounded-md cursor-pointer"
              >
                Sign In with Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
