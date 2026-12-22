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

export interface MediaItem {
  url: string;
  type: 'image' | 'video';
  name: string;
}

export const DEFAULT_LOGO_PATH = '/assets/aistudio/Screenshot_2026-12-21_200933_39c603bc.png';

export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  currencySymbol: string;
  supportEmail: string;
  logoUrl: string;
  logoBox: boolean;
  heroKicker: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  categoriesHeading: string;
  categoriesSubtitle: string;
  featuredHeading: string;
  featuredSubtitle: string;
  processHeading: string;
  processSubtitle: string;
  accentColor: string;
  onAccentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  inputBgColor: string;
  borderColor: string;
  textColor: string;
  softTextColor: string;
  mutedTextColor: string;
  subtleTextColor: string;
  storeNameColor: string;
  whatsappColor: string;
  showcaseVideoUrl: string;
  showcaseVideoTitle: string;
  showcaseVideoSubtitle: string;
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
  media: MediaItem[];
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
  media: MediaItem[];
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
  storeName: 'MG Esports Shop',
  tagline: 'Curated exchange for verified gaming IDs, supercars, X-Suits, UC, gems, and popularity.',
  whatsappNumber: '8801700000000',
  currencySymbol: '$',
  supportEmail: 'arnob6785@gmail.com',
  logoUrl: DEFAULT_LOGO_PATH,
  logoBox: true,
  heroKicker: 'Private Gaming Exchange · Escrow Protected',
  heroHeadline: 'Buy and sell rare gaming assets with complete certainty.',
  heroSubtitle: 'Verified game IDs, limited supercars, maxed X-Suits, instant UC and gem top-ups, and popularity bundles—backed by direct WhatsApp escrow.',
  heroPrimaryCta: 'Browse Marketplace',
  heroSecondaryCta: 'Sell an Asset',
  categoriesHeading: 'Explore by category',
  categoriesSubtitle: 'Every tier of gaming collectible, currency, and verified account in one exchange.',
  featuredHeading: 'Featured listings',
  featuredSubtitle: 'Live inventory published directly from the admin vault.',
  processHeading: 'How verified trading works',
  processSubtitle: 'Every order and seller submission flows through our central desk for secure handover, receipt confirmation, and dispute-free delivery.',
  accentColor: '#D4AF37',
  onAccentColor: '#0B0C0F',
  backgroundColor: '#0B0C0F',
  surfaceColor: '#13151A',
  inputBgColor: '#0B0C0F',
  borderColor: '#2A2E37',
  textColor: '#F3F4F6',
  softTextColor: '#D1D5DB',
  mutedTextColor: '#9CA3AF',
  subtleTextColor: '#6B7280',
  storeNameColor: '#F3F4F6',
  whatsappColor: '#25D366',
  showcaseVideoUrl: '',
  showcaseVideoTitle: '',
  showcaseVideoSubtitle: '',
};
