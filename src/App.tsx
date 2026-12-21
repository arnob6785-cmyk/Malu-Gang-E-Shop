import React, { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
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
    document.title = settings.storeName;
  }, [settings.storeName]);

  const floatingWa = buildWhatsAppLink(
    settings.whatsappNumber,
    `Hello ${settings.storeName}, I need assistance on the marketplace.`
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0C0F] text-[#F3F4F6]">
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

      {/* Quiet floating WhatsApp button on buyer-facing pages */}
      {route.view !== 'admin' && (
        <a
          href={floatingWa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 h-11 px-4 rounded-md bg-[#13151A] border border-[#D4AF37]/40 text-[#D4AF37] shadow-lg hover:bg-[#181B22] hover:border-[#D4AF37] transition-colors text-xs font-medium"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-5 z-50 max-w-sm flex items-center gap-3 px-4 py-3 rounded-md border text-sm shadow-lg ${
            toast.tone === 'success'
              ? 'bg-[#13151A] border-emerald-500/40 text-emerald-300'
              : toast.tone === 'error'
              ? 'bg-[#13151A] border-rose-500/40 text-rose-300'
              : 'bg-[#13151A] border-white/15 text-[#F3F4F6]'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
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
