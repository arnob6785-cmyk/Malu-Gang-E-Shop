import type { ImageKey, ListingCategory } from '../types';

export interface SeedListingItem {
  title: string;
  category: ListingCategory;
  game: string;
  price: number;
  stock: number;
  deliveryTime: string;
  description: string;
  highlights: string[];
  imageKey: ImageKey;
  featured: boolean;
}

export const STARTER_CATALOG: SeedListingItem[] = [
  {
    title: 'Conqueror Mythic Fashion Account · 18 Max Labs',
    category: 'game_ids',
    game: 'PUBG Mobile',
    price: 890,
    stock: 1,
    deliveryTime: 'Escrow 1–2 hrs',
    description:
      'Legacy Season 4 account featuring Conqueror titles, 18 upgradeable weapon labs including M416 Glacier Max, clean single-email bind ready for immediate handover via verified escrow.',
    highlights: ['Level 82 Collection', 'M416 Glacier Max', 'Clean Single Email Bind', '14 Mythic Lobby Titles'],
    imageKey: 'game_ids',
    featured: true,
  },
  {
    title: 'Gilded Hypercar Garage Unlock · Full Masterpiece',
    category: 'supercars',
    game: 'PUBG Mobile',
    price: 420,
    stock: 3,
    deliveryTime: '30–60 min',
    description:
      'Exclusive limited-edition supercar skin voucher transferred safely to your UID via authorized gifting protocol. Features signature exhaust sound and custom finish.',
    highlights: ['Limited Collab Livery', 'Direct UID Transfer', 'Escrow Protected', 'No Password Needed'],
    imageKey: 'supercars',
    featured: true,
  },
  {
    title: 'Sovereign Obsidian X-Suit · Level 6 Maxed',
    category: 'xsuits',
    game: 'PUBG Mobile',
    price: 640,
    stock: 2,
    deliveryTime: 'Escrow 1–2 hrs',
    description:
      'Collector-grade maxed X-Suit unlock with full spawn-island entrance animation, matching parachute, kill broadcast, and mythic helmet skin included.',
    highlights: ['6-Star Final Form', 'Custom Lobby Animation', 'Kill Broadcast Active', 'Verified Original Owner'],
    imageKey: 'xsuits',
    featured: true,
  },
  {
    title: '8,100 UC Instant Top-Up Pack',
    category: 'uc_gems',
    game: 'PUBG Mobile',
    price: 92,
    stock: 50,
    deliveryTime: 'Instant (5 min)',
    description:
      'Authorized direct UID top-up delivered within minutes. Zero login required — enter your Player ID at checkout or confirm immediately on WhatsApp.',
    highlights: ['Official Direct Top-Up', 'UID Only · Safe', '5 Min Average Delivery', 'Receipt Provided'],
    imageKey: 'uc_gems',
    featured: true,
  },
  {
    title: '50,000 Popularity Prestige Bundle',
    category: 'popularity',
    game: 'PUBG Mobile',
    price: 28,
    stock: 40,
    deliveryTime: '15–30 min',
    description:
      'Boost your profile rank or win your Popularity Battle round with 50,000 verified popularity points delivered directly to your Player ID.',
    highlights: ['50,000 Points Guaranteed', 'Battle Event Eligible', 'Live Proof Screenshot', '24/7 WhatsApp Support'],
    imageKey: 'popularity',
    featured: true,
  },
  {
    title: '10,000 Diamonds Direct Vault Pack',
    category: 'uc_gems',
    game: 'Free Fire',
    price: 78,
    stock: 60,
    deliveryTime: 'Instant (5 min)',
    description:
      'High-value diamond pack credited directly to your regional UID. Ideal for Evo gun spins, mystery shop events, and seasonal pass unlocks.',
    highlights: ['Direct UID Credit', 'Global & BD Regions', 'Zero Ban Risk', 'Instant Confirmation'],
    imageKey: 'uc_gems',
    featured: false,
  },
  {
    title: 'Radiant Collector Account · 240+ Skins',
    category: 'game_ids',
    game: 'Valorant',
    price: 540,
    stock: 1,
    deliveryTime: 'Escrow 1–2 hrs',
    description:
      'Peak Immortal/Radiant account with Champions bundles, Kuronami, Reaver, and full original email transfer. Lifetime recovery guarantee via Malu Gang Vault.',
    highlights: ['Original Email Included', '240+ Weapon Skins', 'AP Region Ready', 'Verified Ownership'],
    imageKey: 'game_ids',
    featured: false,
  },
  {
    title: 'Matte Graphite Exotic Coupé Key',
    category: 'supercars',
    game: 'PUBG Mobile',
    price: 265,
    stock: 4,
    deliveryTime: '30–60 min',
    description:
      'Sleek matte graphite sports car key delivered via verified lobby gifting. Compatible with all ranked and classic matches.',
    highlights: ['Matte Graphite Finish', '1-Key Instant Gift', 'Full Escrow Guarantee', 'Live Video Proof'],
    imageKey: 'supercars',
    featured: true,
  },
];
