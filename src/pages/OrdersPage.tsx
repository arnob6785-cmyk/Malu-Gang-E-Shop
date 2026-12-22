import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  formatDate,
  formatMoney,
  ORDER_STATUS_STYLE,
  toDate,
} from '../lib/validators';
import { buildOrderWhatsAppMessage, buildWhatsAppLink } from '../lib/whatsapp';
import {
  CATEGORY_META,
  PAYMENT_METHOD_LABELS,
  type AppRoute,
  type ListingCategory,
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from '../types';

interface OrdersPageProps {
  onNavigate: (next: AppRoute) => void;
}

export function OrdersPage({ onNavigate }: OrdersPageProps) {
  const { user, authReady, settings, signIn, notify } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const loadOrders = async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoading(true);
    try {
      const q = query(
        collection(db, 'orders'),
        where('buyerUid', '==', user.uid),
        limit(50)
      );
      const snap = await getDocs(q);
      const rows = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            buyerUid: String(data.buyerUid ?? ''),
            buyerName: String(data.buyerName ?? ''),
            buyerEmail: String(data.buyerEmail ?? ''),
            buyerPhone: String(data.buyerPhone ?? ''),
            gamePlayerId: String(data.gamePlayerId ?? ''),
            listingId: String(data.listingId ?? ''),
            listingTitle: String(data.listingTitle ?? ''),
            category: (data.category as ListingCategory) ?? 'other',
            quantity: Number(data.quantity ?? 1),
            unitPrice: Number(data.unitPrice ?? 0),
            totalAmount: Number(data.totalAmount ?? 0),
            paymentMethod: (data.paymentMethod as PaymentMethod) ?? 'whatsapp_escrow',
            notes: String(data.notes ?? ''),
            status: (data.status as OrderStatus) ?? 'pending',
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
          };
        })
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      setOrders(rows);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      void loadOrders();
    } else if (authReady) {
      setOrders([]);
    }
  }, [authReady, user?.uid]);

  const handleCancelOrder = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      notify('Order cancelled.', 'info');
      await loadOrders();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-5xl px-5 sm:px-8 py-20 text-center text-sm text-[#9CA3AF]">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#F3F4F6]">Track your orders</h1>
        <p className="mt-3 text-sm text-[#9CA3AF]">
          Sign in with Google to view your private purchase history, delivery statuses, and WhatsApp order receipts.
        </p>
        <button
          type="button"
          onClick={() => void signIn()}
          className="mt-7 px-6 py-3 text-sm font-semibold text-[#0B0C0F] bg-accent rounded-md hover:bg-accent-hover transition-colors cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F3F4F6]">My orders</h1>
          <p className="mt-2 text-sm text-[#9CA3AF]">
            Signed in as {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'shop', category: 'all' })}
          className="px-4 py-2 text-xs font-medium text-accent border border-accent/40 rounded-md hover:bg-accent/10 cursor-pointer self-start sm:self-auto"
        >
          Continue Shopping
        </button>
      </div>

      {loading ? (
        <p className="py-12 text-sm text-[#9CA3AF]">Loading your orders...</p>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-lg border border-white/[0.08] bg-[#13151A] p-8 sm:p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#F3F4F6]">No orders yet</h2>
          <p className="mt-2 text-sm text-[#9CA3AF]">
            Once you place an order from the marketplace, it will appear here with live status updates.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'shop', category: 'all' })}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-[#0B0C0F] bg-accent hover:bg-accent-hover rounded-md cursor-pointer"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => {
            const waHref = buildWhatsAppLink(
              settings.whatsappNumber,
              buildOrderWhatsAppMessage({
                storeName: settings.storeName,
                orderId: order.id,
                listingTitle: order.listingTitle,
                quantity: order.quantity,
                totalFormatted: formatMoney(order.totalAmount, settings.currencySymbol),
                gamePlayerId: order.gamePlayerId,
                paymentMethod: PAYMENT_METHOD_LABELS[order.paymentMethod],
              })
            );

            return (
              <div
                key={order.id}
                className="rounded-lg border border-white/[0.08] bg-[#13151A] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                    <span className="font-mono text-[#F3F4F6]">#{order.id.slice(0, 8).toUpperCase()}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CATEGORY_META[order.category].label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(order.createdAt)}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F3F4F6]">
                    {order.listingTitle}
                  </h3>
                  <p className="text-xs text-[#9CA3AF]">
                    Qty <span className="font-mono text-[#F3F4F6]">{order.quantity}</span>
                    {' · '}Player UID <span className="font-mono text-[#F3F4F6]">{order.gamePlayerId}</span>
                    {' · '}{PAYMENT_METHOD_LABELS[order.paymentMethod]}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:text-right">
                  <div>
                    <p className="font-mono tabular-nums text-lg font-semibold text-[#F3F4F6]">
                      {formatMoney(order.totalAmount, settings.currencySymbol)}
                    </p>
                    <p className={`text-xs font-medium capitalize ${ORDER_STATUS_STYLE[order.status]}`}>
                      {order.status}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#052E16] rounded-md hover:opacity-90 transition-opacity whitespace-nowrap"
                      style={{ backgroundColor: 'var(--theme-whatsapp)' }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(order.id)}
                        className="px-3.5 py-2 text-xs font-medium text-[#9CA3AF] border border-white/10 rounded-md hover:text-rose-400 hover:border-rose-400/40 cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
