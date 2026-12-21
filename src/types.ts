export type ListingCategory =
  | 'game_ids'
  | 'supercars'
  | 'xsuits'
  | 'uc_gems'
  | 'popularity'
  | 'other';

export type ImageKey =
  | 'game_ids'
  | 'supercars'
  | 'xsuits'
  | 'uc_gems'
  | 'popularity'
  | 'vault';

export type ListingStatus = 'active' | 'sold' | 'archived';

export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';

export type PaymentMethod =
  | 'whatsapp_escrow'
  | 'bank_transfer'
  | 'mobile_wallet'
  | 'crypto';

export type SellRequestStatus = 'pending' | 'approved' | 'rejected' | 'listed';

export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  currencySymbol: string;
  supportEmail: string;
  updatedAt?: Date | null;
}

export interface Listing {
  id: string;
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
  featured: boolean;
  status: ListingStatus;
  sellerId: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface Order {
  id: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  gamePlayerId: string;
  listingId: string;
  listingTitle: string;
  category: ListingCategory;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  notes: string;
  status: OrderStatus;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface SellRequest {
  id: string;
  sellerUid: string;
  sellerName: string;
  sellerPhone: string;
  title: string;
  category: ListingCategory;
  game: string;
  askingPrice: number;
  description: string;
  accountInfo: string;
  status: SellRequestStatus;
  adminNote: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export type AppRoute =
  | { view: 'home' }
  | { view: 'shop'; category?: ListingCategory | 'all' }
  | { view: 'product'; listingId: string }
  | { view: 'sell' }
  | { view: 'orders' }
  | { view: 'admin' };

export const CATEGORY_META: Record<
  ListingCategory,
  { label: string; shortLabel: string; description: string; imageKey: ImageKey }
> = {
  game_ids: {
    label: 'Game IDs',
    shortLabel: 'IDs',
    description: 'Verified high-level accounts with rare mythics, maxed labs, and clean binds.',
    imageKey: 'game_ids',
  },
  supercars: {
    label: 'Supercars',
    shortLabel: 'Supercars',
    description: 'Exclusive hypercar collaborations, limited liveries, and garage unlocks.',
    imageKey: 'supercars',
  },
  xsuits: {
    label: 'X-Suits',
    shortLabel: 'X-Suits',
    description: 'Upgradeable X-Suits, rare gilded outfits, and full-tier collectors sets.',
    imageKey: 'xsuits',
  },
  uc_gems: {
    label: 'UC & Gems',
    shortLabel: 'UC & Gems',
    description: 'Fast top-ups for UC, Diamonds, Gems, and in-game currencies via UID.',
    imageKey: 'uc_gems',
  },
  popularity: {
    label: 'Popularity',
    shortLabel: 'Popularity',
    description: 'High-volume popularity packs, event battles, and prestige profile boosts.',
    imageKey: 'popularity',
  },
  other: {
    label: 'Other Items',
    shortLabel: 'Other',
    description: 'Clans, gift vouchers, rename cards, companion skins, and custom requests.',
    imageKey: 'vault',
  },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  whatsapp_escrow: 'WhatsApp Escrow',
  bank_transfer: 'Bank Transfer',
  mobile_wallet: 'Mobile Wallet (bKash / Nagad / UPI)',
  crypto: 'Crypto (USDT)',
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Malu Gang Vault',
  tagline: 'Curated exchange for verified gaming IDs, supercars, X-Suits, UC, gems, and popularity.',
  whatsappNumber: '8801700000000',
  currencySymbol: '$',
  supportEmail: 'arnob6785@gmail.com',
};
