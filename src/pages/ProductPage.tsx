import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useApp, mapListingDoc } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { resolveListingImage } from '../lib/images';
import {
  clampString,
  formatMoney,
  roundMoney,
  validateOrderInput,
} from '../lib/validators';
import {
  buildListingWhatsAppMessage,
  buildOrderWhatsAppMessage,
  buildWhatsAppLink,
} from '../lib/whatsapp';
import {
  CATEGORY_META,
  PAYMENT_METHOD_LABELS,
  type AppRoute,
  type Listing,
  type PaymentMethod,
} from '../types';

interface ProductPageProps {
  listingId: string;
  onNavigate: (next: AppRoute) => void;
}

export function ProductPage({ listingId, onNavigate }: ProductPageProps) {
  const { user, settings, listings, signIn, notify } = useApp();

  const cached = listings.find((l) => l.id === listingId) ?? null;
  const [listing, setListing] = useState<Listing | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [imgFailed, setImgFailed] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [gamePlayerId, setGamePlayerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('whatsapp_escrow');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    total: number;
    quantity: number;
    gamePlayerId: string;
    paymentMethod: PaymentMethod;
  } | null>(null);

  useEffect(() => {
    if (user?.displayName && !buyerName) {
      setBuyerName(user.displayName);
    }
  }, [user, buyerName]);

  useEffect(() => {
    if (cached) {
      setListing(cached);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    getDoc(doc(db, 'listings', listingId))
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          setListing(mapListingDoc(snap.id, snap.data() as Record<string, unknown>));
        } else {
          setListing(null);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch listing:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listingId, cached]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#13151A] rounded-lg" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 bg-[#13151A] rounded" />
            <div className="h-8 w-3/4 bg-[#13151A] rounded" />
            <div className="h-6 w-28 bg-[#13151A] rounded" />
            <div className="h-64 w-full bg-[#13151A] rounded-lg mt-6" />
          </div>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#F3F4F6]">Listing not found</h1>
        <p className="mt-2 text-sm text-[#9CA3AF]">
          This item may have been sold, removed, or archived.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'shop', category: 'all' })}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-[#0B0C0F] bg-[#D4AF37] rounded-md cursor-pointer"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  const maxQty = Math.min(100, Math.max(1, listing.stock));
  const totalAmount = roundMoney(listing.price * quantity);
  const directWaHref = buildWhatsAppLink(
    settings.whatsappNumber,
    buildListingWhatsAppMessage({
      storeName: settings.storeName,
      title: listing.title,
      game: listing.game,
      priceFormatted: formatMoney(listing.price, settings.currencySymbol),
      listingId: listing.id,
    })
  );

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      await signIn();
      return;
    }

    if (!user.emailVerified || !user.email) {
      setFormError('Your Google account must have a verified email to place tracked orders.');
      return;
    }

    if (listing.status !== 'active' || listing.stock < 1) {
      setFormError('This listing is currently unavailable for direct checkout.');
      return;
    }

    const validationError = validateOrderInput({
      buyerName,
      buyerPhone,
      gamePlayerId,
      quantity,
      stock: listing.stock,
      notes,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        buyerUid: user.uid,
        buyerName: clampString(buyerName, 80),
        buyerEmail: clampString(user.email, 120),
        buyerPhone: clampString(buyerPhone, 25),
        gamePlayerId: clampString(gamePlayerId, 60),
        listingId: listing.id,
        listingTitle: clampString(listing.title, 100),
        category: listing.category,
        quantity,
        unitPrice: listing.price,
        totalAmount,
        paymentMethod,
        notes: clampString(notes, 500),
        status: 'pending' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'orders'), payload);
      setConfirmedOrder({
        id: docRef.id,
        total: totalAmount,
        quantity,
        gamePlayerId: payload.gamePlayerId,
        paymentMethod,
      });
      notify('Order placed successfully. You can confirm on WhatsApp now.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 sm:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => onNavigate({ view: 'shop', category: listing.category })}
        className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F3F4F6] mb-8 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {CATEGORY_META[listing.category].label}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Gallery & Description */}
        <div className="lg:col-span-7 space-y-8">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#13151A]">
            {!imgFailed ? (
              <img
                src={resolveListingImage(listing)}
                alt={listing.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#181B22] p-8">
                <span className="font-display text-xl text-[#9CA3AF]">{listing.game}</span>
              </div>
            )}
          </div>

          <div className="border-t border-white/[0.08] pt-8">
            <h2 className="font-display text-xl font-semibold text-[#F3F4F6]">Overview</h2>
            <p className="mt-3 text-sm sm:text-base text-[#D1D5DB] leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>
          </div>

          {listing.highlights.length > 0 && (
            <div className="border-t border-white/[0.08] pt-8">
              <h2 className="font-display text-xl font-semibold text-[#F3F4F6]">Included details</h2>
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {listing.highlights.map((hl, i) => (
                  <li key={`${hl}-${i}`} className="flex items-start gap-2.5 text-sm text-[#D1D5DB]">
                    <Check className="h-4 w-4 text-[#D4AF37] mt-0.5 shrink-0" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-white/[0.08] pt-6 flex items-start gap-3 text-xs text-[#9CA3AF]">
            <ShieldCheck className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Protected by {settings.storeName} escrow desk. Never share passwords in order notes—only provide your public Player UID or IGN.
            </p>
          </div>
        </div>

        {/* Right Sticky Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-lg border border-white/[0.08] bg-[#13151A] p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
              <span>{CATEGORY_META[listing.category].label}</span>
              <span aria-hidden="true">·</span>
              <span>{listing.game}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-semibold text-[#F3F4F6] leading-snug">
              {listing.title}
            </h1>

            <div className="mt-5 pb-6 border-b border-white/[0.08] flex items-baseline justify-between gap-4">
              <p className="font-mono tabular-nums text-3xl font-semibold text-[#D4AF37]">
                {formatMoney(listing.price, settings.currencySymbol)}
              </p>
              <p className="text-xs text-[#9CA3AF] font-mono tabular-nums">
                {listing.stock > 0 ? `${listing.stock} in stock · ${listing.deliveryTime}` : 'Sold out'}
              </p>
            </div>

            {confirmedOrder ? (
              <div className="pt-6 space-y-5">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                  <Check className="h-4 w-4" />
                  Order #{confirmedOrder.id.slice(0, 8).toUpperCase()} received
                </div>
                <p className="text-sm text-[#D1D5DB] leading-relaxed">
                  Total due:{' '}
                  <span className="font-mono tabular-nums font-semibold text-[#F3F4F6]">
                    {formatMoney(confirmedOrder.total, settings.currencySymbol)}
                  </span>{' '}
                  for Player ID <span className="font-mono text-[#F3F4F6]">{confirmedOrder.gamePlayerId}</span>. Message our WhatsApp desk below to complete payment verification and instant delivery.
                </p>

                <a
                  href={buildWhatsAppLink(
                    settings.whatsappNumber,
                    buildOrderWhatsAppMessage({
                      storeName: settings.storeName,
                      orderId: confirmedOrder.id,
                      listingTitle: listing.title,
                      quantity: confirmedOrder.quantity,
                      totalFormatted: formatMoney(confirmedOrder.total, settings.currencySymbol),
                      gamePlayerId: confirmedOrder.gamePlayerId,
                      paymentMethod: PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod],
                    })
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B0C0F] bg-[#D4AF37] rounded-md hover:bg-[#E5C55B] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Confirm Order on WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'orders' })}
                  className="w-full py-2.5 text-sm font-medium text-[#F3F4F6] border border-white/15 rounded-md hover:border-white/30 cursor-pointer"
                >
                  View in My Orders
                </button>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#D1D5DB]">Quantity</span>
                  <div className="inline-flex items-center border border-white/15 rounded-md bg-[#0B0C0F]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="h-9 w-9 inline-flex items-center justify-center text-[#D1D5DB] hover:text-[#F3F4F6] disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center font-mono tabular-nums text-sm text-[#F3F4F6]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      disabled={quantity >= maxQty}
                      aria-label="Increase quantity"
                      className="h-9 w-9 inline-flex items-center justify-center text-[#D1D5DB] hover:text-[#F3F4F6] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Your name"
                    maxLength={80}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">WhatsApp / Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="+880 1XXX-XXXXXX"
                    maxLength={25}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Player UID / IGN / Server</label>
                  <input
                    type="text"
                    required
                    value={gamePlayerId}
                    onChange={(e) => setGamePlayerId(e.target.value)}
                    placeholder="e.g. 5123456789 (Global)"
                    maxLength={60}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#D4AF37] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-[#D4AF37] cursor-pointer"
                  >
                    {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                      <option key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Order Notes (optional)</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred handover time or region details"
                    maxLength={500}
                    className="w-full p-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#D4AF37]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-white/[0.08] text-sm">
                  <span className="text-[#9CA3AF]">Total</span>
                  <span className="font-mono tabular-nums text-lg font-semibold text-[#F3F4F6]">
                    {formatMoney(totalAmount, settings.currencySymbol)}
                  </span>
                </div>

                {formError && (
                  <p className="text-xs text-rose-400">{formError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting || listing.stock < 1}
                  className="w-full py-3 text-sm font-semibold text-[#0B0C0F] bg-[#D4AF37] rounded-md hover:bg-[#E5C55B] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {!user
                    ? 'Sign In to Place Order'
                    : submitting
                    ? 'Placing Order...'
                    : listing.stock < 1
                    ? 'Out of Stock'
                    : 'Place Order'}
                </button>

                <a
                  href={directWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-medium text-[#F3F4F6] border border-white/15 rounded-md hover:border-[#D4AF37]/60 hover:text-[#D4AF37] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat / Order on WhatsApp
                </a>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
