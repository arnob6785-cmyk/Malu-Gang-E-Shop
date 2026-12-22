import type { ListingCategory, ImageKey, ListingStatus, PaymentMethod, OrderStatus, SellRequestStatus } from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DIGITS_ONLY_PATTERN = /^[0-9]+$/;

export function clampString(val: string, maxLength: number): string {
  return val.trim().slice(0, maxLength);
}

export function roundMoney(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.round(val * 100) / 100;
}

export function formatMoney(amount: number, currencySymbol = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currencySymbol}${safe.toLocaleString(undefined, {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(date?: Date | null): string {
  if (!date) return 'Just now';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}

export function validateListingPayload(input: {
  title: string;
  category: ListingCategory;
  game: string;
  price: number;
  stock: number;
  deliveryTime: string;
  description: string;
  highlights: string[];
  imageKey: ImageKey;
  imageUrl: string;
  status: ListingStatus;
}): string | null {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 100) return 'Title must be between 2 and 100 characters.';
  if (input.game.trim().length < 2 || input.game.trim().length > 60) return 'Game name must be between 2 and 60 characters.';
  if (!Number.isFinite(input.price) || input.price < 0 || input.price > 10000000) return 'Price must be a valid positive number.';
  if (!Number.isFinite(input.stock) || input.stock < 0 || input.stock > 100000) return 'Stock must be between 0 and 100,000.';
  if (input.deliveryTime.trim().length < 2 || input.deliveryTime.trim().length > 40) return 'Delivery estimate must be 2–40 characters.';
  if (input.description.trim().length < 10 || input.description.trim().length > 1200) return 'Description must be between 10 and 1,200 characters.';
  if (
    input.imageUrl.trim() &&
    !input.imageUrl.trim().startsWith('https://') &&
    !input.imageUrl.trim().startsWith('/src/assets/') &&
    !input.imageUrl.trim().startsWith('/assets/') &&
    !input.imageUrl.trim().startsWith('fsmedia://')
  ) {
    return 'Image URL must start with https:// or be left empty to use the studio cover.';
  }
  if (input.highlights.length > 8) return 'Maximum 8 highlights allowed.';
  return null;
}

export function validateOrderInput(input: {
  buyerName: string;
  buyerPhone: string;
  gamePlayerId: string;
  quantity: number;
  stock: number;
  notes: string;
}): string | null {
  if (input.buyerName.trim().length < 2 || input.buyerName.trim().length > 80) return 'Enter your full name (2–80 characters).';
  if (input.buyerPhone.trim().length < 6 || input.buyerPhone.trim().length > 25) return 'Enter a valid WhatsApp / phone number.';
  if (input.gamePlayerId.trim().length < 2 || input.gamePlayerId.trim().length > 60) return 'Enter your Game UID / Player ID / IGN.';
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 100) return 'Quantity must be between 1 and 100.';
  if (input.quantity > input.stock) return `Only ${input.stock} in stock for this listing.`;
  if (input.notes.length > 500) return 'Notes cannot exceed 500 characters.';
  return null;
}

export function validateSellRequestInput(input: {
  sellerName: string;
  sellerPhone: string;
  title: string;
  game: string;
  askingPrice: number;
  description: string;
  accountInfo: string;
}): string | null {
  if (input.sellerName.trim().length < 2 || input.sellerName.trim().length > 80) return 'Name must be 2–80 characters.';
  if (input.sellerPhone.trim().length < 6 || input.sellerPhone.trim().length > 25) return 'Enter a valid WhatsApp / phone number.';
  if (input.title.trim().length < 3 || input.title.trim().length > 100) return 'Listing title must be 3–100 characters.';
  if (input.game.trim().length < 2 || input.game.trim().length > 60) return 'Game name must be 2–60 characters.';
  if (!Number.isFinite(input.askingPrice) || input.askingPrice <= 0 || input.askingPrice > 10000000) return 'Asking price must be greater than 0.';
  if (input.accountInfo.trim().length < 2 || input.accountInfo.trim().length > 300) return 'Provide brief account/item details (never share passwords).';
  if (input.description.trim().length < 10 || input.description.trim().length > 1200) return 'Description must be 10–1,200 characters.';
  return null;
}

export const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'text-[var(--status-amber)]',
  confirmed: 'text-[var(--status-sky)]',
  delivered: 'text-[var(--status-emerald)]',
  cancelled: 'text-[var(--status-rose)]',
};

export const SELL_STATUS_STYLE: Record<SellRequestStatus, string> = {
  pending: 'text-[var(--status-amber)]',
  approved: 'text-[var(--status-sky)]',
  listed: 'text-[var(--status-emerald)]',
  rejected: 'text-[var(--status-rose)]',
};

export const LISTING_STATUS_STYLE: Record<ListingStatus, string> = {
  active: 'text-[var(--status-emerald)]',
  sold: 'text-[var(--status-amber)]',
  archived: 'text-ink-subtle',
};

export const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'whatsapp_escrow',
  'bank_transfer',
  'mobile_wallet',
  'crypto',
];
