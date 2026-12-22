import React, { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductPage } from './pages/ProductPage';
import { SellPage } from './pages/SellPage';
import { OrdersPage } from './pages/OrdersPage';
import { AdminPage } from './pages/AdminPage';
import { buildWhatsAppLink } from './lib/whatsapp';
import type { AppRoute } from './types';

function AppShell() {
  const { settings, toast, dismissToast } = useApp();
  const [route, setRoute] = useState<AppRoute>({ view: 'home' });

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    document.title = settings.storeName.trim() || 'Gaming Marketplace';
  }, [settings.storeName]);

  const floatingWa = buildWhatsAppLink(
    settings.whatsappNumber,
    `Hello${settings.storeName.trim() ? ` ${settings.storeName}` : ''}, I need assistance on the marketplace.`
  );

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--theme-bg)', color: 'var(--theme-text-effective)' }}
    >
      <Navbar route={route} onNavigate={navigate} />

      <main className="flex-1">
        {route.view === 'home' && <HomePage onNavigate={navigate} />}
        {route.view === 'shop' && (
          <ShopPage
            key={route.category ?? 'all'}
            initialCategory={route.category ?? 'all'}
            onNavigate={navigate}
          />
        )}
        {route.view === 'product' && (
          <ProductPage listingId={route.listingId} onNavigate={navigate} />
        )}
        {route.view === 'sell' && <SellPage />}
        {route.view === 'orders' && <OrdersPage onNavigate={navigate} />}
        {route.view === 'admin' && <AdminPage />}
      </main>

      <Footer onNavigate={navigate} />

      {/* Floating WhatsApp button in green */}
      {route.view !== 'admin' && (
        <a
          href={floatingWa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 h-11 px-4 rounded-md text-on-whatsapp font-semibold shadow-lg hover:opacity-90 transition-opacity text-xs"
          style={{ backgroundColor: 'var(--theme-whatsapp)' }}
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}

      <AuthModal />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-auto z-50 sm:max-w-sm flex items-center justify-between gap-3 px-4 py-3 rounded-md border text-sm shadow-lg bg-panel ${
            toast.tone === 'success'
              ? 'border-[var(--status-emerald)]/40 text-[var(--status-emerald)]'
              : toast.tone === 'error'
              ? 'border-[var(--status-rose)]/40 text-[var(--status-rose)]'
              : 'border-line-strong text-ink'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
