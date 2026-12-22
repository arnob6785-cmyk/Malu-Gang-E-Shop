import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_STORE_SETTINGS,
  type Listing,
  type ListingCategory,
  type ListingStatus,
  type ImageKey,
  type StoreSettings,
} from '../types';
import { clampString, toDate } from '../lib/validators';
import { normalizeMediaList } from '../lib/storage';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  settings: StoreSettings;
  listings: Listing[];
  listingsLoading: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signIn: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logOut: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshListings: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toast: ToastMessage | null;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function safeHex(val: unknown, fallback: string): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return HEX_COLOR_RE.test(s) ? s : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function pickReadable(bgHex: string, preferredHex: string, lightFallback = '#F3F4F6', darkFallback = '#111827'): string {
  if (contrastRatio(bgHex, preferredHex) >= 4.2) return preferredHex;
  const isLight = relativeLuminance(bgHex) > 0.45;
  return isLight ? darkFallback : lightFallback;
}

function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method, or use Continue with Google.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed.';
  }
}

export function mapListingDoc(id: string, data: Record<string, unknown>): Listing {
  return {
    id,
    title: String(data.title ?? ''),
    category: (data.category as ListingCategory) ?? 'other',
    game: String(data.game ?? ''),
    price: Number(data.price ?? 0),
    stock: Number(data.stock ?? 0),
    deliveryTime: String(data.deliveryTime ?? ''),
    description: String(data.description ?? ''),
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String).slice(0, 8) : [],
    imageKey: (data.imageKey as ImageKey) ?? 'vault',
    imageUrl: String(data.imageUrl ?? ''),
    media: normalizeMediaList(data.media),
    featured: Boolean(data.featured),
    status: (data.status as ListingStatus) ?? 'active',
    sellerId: String(data.sellerId ?? ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [listings, setListings] = useState<Listing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 5000);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);
  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  // Apply admin-editable theme colors live with automatic contrast protection for ANY background
  useEffect(() => {
    const root = document.documentElement;
    const bg = safeHex(settings.backgroundColor, DEFAULT_STORE_SETTINGS.backgroundColor);
    const rawSurface = safeHex(settings.surfaceColor, DEFAULT_STORE_SETTINGS.surfaceColor);
    const requestedText = safeHex(settings.textColor, DEFAULT_STORE_SETTINGS.textColor);
    const requestedStoreName = safeHex(settings.storeNameColor, DEFAULT_STORE_SETTINGS.storeNameColor);
    const accent = safeHex(settings.accentColor, DEFAULT_STORE_SETTINGS.accentColor);
    const wa = safeHex(settings.whatsappColor, DEFAULT_STORE_SETTINGS.whatsappColor);

    const bgIsLight = relativeLuminance(bg) > 0.45;
    // If admin made page background light while leaving surface at the dark default, soften surface to match
    const surface =
      bgIsLight && rawSurface.toLowerCase() === '#13151a'
        ? '#F4F4F5'
        : !bgIsLight && rawSurface.toLowerCase() === '#ffffff'
        ? '#13151A'
        : rawSurface;
    const surfaceIsLight = relativeLuminance(surface) > 0.45;

    const effectiveText = pickReadable(bg, requestedText);
    const effectiveStoreName = pickReadable(bg, requestedStoreName);
    const onAccent = relativeLuminance(accent) > 0.42 ? '#0B0C0F' : '#FFFFFF';
    const onWhatsapp = relativeLuminance(wa) > 0.42 ? '#052E16' : '#FFFFFF';
    // Make accent readable when used as text directly on bg (e.g. bright yellow on white gets slightly deepened)
    const accentText =
      contrastRatio(bg, accent) >= 2.8
        ? accent
        : bgIsLight
        ? `color-mix(in srgb, ${accent} 70%, black)`
        : `color-mix(in srgb, ${accent} 80%, white)`;

    root.setAttribute('data-theme', bgIsLight ? 'light' : 'dark');
    root.style.colorScheme = bgIsLight ? 'light' : 'dark';
    root.style.setProperty('--theme-bg', bg);
    root.style.setProperty('--theme-surface', surface);
    root.style.setProperty(
      '--theme-input-bg',
      surfaceIsLight ? '#FFFFFF' : '#0B0C0F'
    );
    root.style.setProperty('--theme-text', requestedText);
    root.style.setProperty('--theme-text-effective', effectiveText);
    root.style.setProperty('--theme-text-soft', bgIsLight ? '#374151' : '#D1D5DB');
    root.style.setProperty('--theme-text-muted', bgIsLight ? '#4B5563' : '#9CA3AF');
    root.style.setProperty('--theme-text-subtle', bgIsLight ? '#6B7280' : '#6B7280');
    root.style.setProperty(
      '--theme-border',
      bgIsLight ? 'rgba(17, 24, 39, 0.12)' : 'rgba(255, 255, 255, 0.08)'
    );
    root.style.setProperty(
      '--theme-border-strong',
      bgIsLight ? 'rgba(17, 24, 39, 0.22)' : 'rgba(255, 255, 255, 0.16)'
    );
    root.style.setProperty(
      '--theme-hover-bg',
      bgIsLight ? 'rgba(17, 24, 39, 0.05)' : 'rgba(255, 255, 255, 0.04)'
    );
    root.style.setProperty('--theme-store-name', requestedStoreName);
    root.style.setProperty('--theme-store-name-effective', effectiveStoreName);
    root.style.setProperty('--theme-accent', accent);
    root.style.setProperty('--theme-accent-text', accentText);
    root.style.setProperty(
      '--theme-accent-hover',
      relativeLuminance(accent) > 0.55
        ? `color-mix(in srgb, ${accent} 88%, black)`
        : `color-mix(in srgb, ${accent} 82%, white)`
    );
    root.style.setProperty('--theme-on-accent', onAccent);
    root.style.setProperty('--theme-whatsapp', wa);
    root.style.setProperty('--theme-on-whatsapp', onWhatsapp);
    root.style.setProperty('--status-amber', bgIsLight ? '#B45309' : '#FBBF24');
    root.style.setProperty('--status-sky', bgIsLight ? '#0369A1' : '#38BDF8');
    root.style.setProperty('--status-emerald', bgIsLight ? '#047857' : '#34D399');
    root.style.setProperty('--status-rose', bgIsLight ? '#BE123C' : '#FB7185');
  }, [
    settings.backgroundColor,
    settings.surfaceColor,
    settings.textColor,
    settings.storeNameColor,
    settings.accentColor,
    settings.whatsappColor,
  ]);

  const refreshSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'store'));
      if (snap.exists()) {
        const d = snap.data();
        const loadedLogoUrl =
          typeof d.logoUrl === 'string' && d.logoUrl.trim() ? d.logoUrl.trim() : DEFAULT_STORE_SETTINGS.logoUrl;
        setSettings({
          storeName: typeof d.storeName === 'string' ? d.storeName : DEFAULT_STORE_SETTINGS.storeName,
          tagline: String(d.tagline || DEFAULT_STORE_SETTINGS.tagline),
          whatsappNumber: String(d.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber),
          currencySymbol: String(d.currencySymbol || DEFAULT_STORE_SETTINGS.currencySymbol),
          supportEmail: String(d.supportEmail || DEFAULT_STORE_SETTINGS.supportEmail),
          logoUrl: loadedLogoUrl,
          logoBox:
            typeof d.logoBox === 'boolean'
              ? d.logoBox
              : loadedLogoUrl === DEFAULT_STORE_SETTINGS.logoUrl,
          heroKicker: typeof d.heroKicker === 'string' && d.heroKicker.trim() ? d.heroKicker : DEFAULT_STORE_SETTINGS.heroKicker,
          heroHeadline: typeof d.heroHeadline === 'string' && d.heroHeadline.trim() ? d.heroHeadline : DEFAULT_STORE_SETTINGS.heroHeadline,
          heroSubtitle: typeof d.heroSubtitle === 'string' && d.heroSubtitle.trim() ? d.heroSubtitle : DEFAULT_STORE_SETTINGS.heroSubtitle,
          heroPrimaryCta: typeof d.heroPrimaryCta === 'string' && d.heroPrimaryCta.trim() ? d.heroPrimaryCta : DEFAULT_STORE_SETTINGS.heroPrimaryCta,
          heroSecondaryCta: typeof d.heroSecondaryCta === 'string' && d.heroSecondaryCta.trim() ? d.heroSecondaryCta : DEFAULT_STORE_SETTINGS.heroSecondaryCta,
          categoriesHeading: typeof d.categoriesHeading === 'string' && d.categoriesHeading.trim() ? d.categoriesHeading : DEFAULT_STORE_SETTINGS.categoriesHeading,
          categoriesSubtitle: typeof d.categoriesSubtitle === 'string' && d.categoriesSubtitle.trim() ? d.categoriesSubtitle : DEFAULT_STORE_SETTINGS.categoriesSubtitle,
          featuredHeading: typeof d.featuredHeading === 'string' && d.featuredHeading.trim() ? d.featuredHeading : DEFAULT_STORE_SETTINGS.featuredHeading,
          featuredSubtitle: typeof d.featuredSubtitle === 'string' && d.featuredSubtitle.trim() ? d.featuredSubtitle : DEFAULT_STORE_SETTINGS.featuredSubtitle,
          processHeading: typeof d.processHeading === 'string' && d.processHeading.trim() ? d.processHeading : DEFAULT_STORE_SETTINGS.processHeading,
          processSubtitle: typeof d.processSubtitle === 'string' && d.processSubtitle.trim() ? d.processSubtitle : DEFAULT_STORE_SETTINGS.processSubtitle,
          accentColor: safeHex(d.accentColor, DEFAULT_STORE_SETTINGS.accentColor),
          backgroundColor: safeHex(d.backgroundColor, DEFAULT_STORE_SETTINGS.backgroundColor),
          surfaceColor: safeHex(d.surfaceColor, DEFAULT_STORE_SETTINGS.surfaceColor),
          textColor: safeHex(d.textColor, DEFAULT_STORE_SETTINGS.textColor),
          storeNameColor: safeHex(d.storeNameColor, DEFAULT_STORE_SETTINGS.storeNameColor),
          whatsappColor: safeHex(d.whatsappColor, DEFAULT_STORE_SETTINGS.whatsappColor),
          showcaseVideoUrl: typeof d.showcaseVideoUrl === 'string' ? d.showcaseVideoUrl.trim() : '',
          showcaseVideoTitle: typeof d.showcaseVideoTitle === 'string' ? d.showcaseVideoTitle : '',
          showcaseVideoSubtitle: typeof d.showcaseVideoSubtitle === 'string' ? d.showcaseVideoSubtitle : '',
          updatedAt: toDate(d.updatedAt),
        });
      }
    } catch {
      // Keep defaults if document not created yet
    }
  }, []);

  const refreshListings = useCallback(async () => {
    setListingsLoading(true);
    try {
      const q = query(
        collection(db, 'listings'),
        where('status', '==', 'active'),
        limit(100)
      );
      const snap = await getDocs(q);
      const rows = snap.docs
        .map((d) => mapListingDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      setListings(rows);
    } catch (error) {
      console.error('Failed to load listings:', error);
    } finally {
      setListingsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);

      if (nextUser) {
        const verified = Boolean(nextUser.emailVerified);
        const matchesBootstrap = verified && nextUser.email === BOOTSTRAP_ADMIN_EMAIL;
        let adminFound = matchesBootstrap;

        if (!adminFound && verified) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
            adminFound = adminSnap.exists();
          } catch {
            adminFound = false;
          }
        }
        setIsAdmin(adminFound);

        if (verified && nextUser.email) {
          const profileRef = doc(db, 'users', nextUser.uid);
          try {
            const existingSnap = await getDoc(profileRef);
            const safePhoto =
              nextUser.photoURL && nextUser.photoURL.startsWith('https://')
                ? clampString(nextUser.photoURL, 500)
                : '';
            const safeName = clampString(nextUser.displayName || nextUser.email.split('@')[0], 80);
            if (!existingSnap.exists()) {
              await setDoc(profileRef, {
                uid: nextUser.uid,
                displayName: safeName,
                email: clampString(nextUser.email, 120),
                photoURL: safePhoto,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (error) {
            console.warn('Profile sync skipped:', error);
          }
        }
      } else {
        setIsAdmin(false);
      }

      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    void refreshSettings();
    void refreshListings();
  }, [refreshSettings, refreshListings]);

  const signIn = useCallback(async () => {
    setAuthModalOpen(true);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      notify('Signed in with Google.', 'success');
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }, [notify]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        setAuthModalOpen(false);
        if (!cred.user.emailVerified) {
          notify('Signed in. Verify your email from your inbox to place orders or access admin features.', 'info');
        } else {
          notify('Signed in successfully.', 'success');
        }
      } catch (error) {
        throw new Error(mapAuthError(error));
      }
    },
    [notify]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: clampString(name, 80) });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore verification send throttling
        }
        setAuthModalOpen(false);
        notify('Account created! Please check your email inbox to verify your address.', 'success');
      } catch (error) {
        throw new Error(mapAuthError(error));
      }
    },
    [notify]
  );

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      notify('Verification email sent. Check your inbox and spam folder.', 'success');
    } catch (error) {
      notify(mapAuthError(error), 'error');
    }
  }, [notify]);

  const logOut = useCallback(async () => {
    try {
      await signOut(auth);
      notify('Signed out.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'auth/signOut');
    }
  }, [notify]);

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        settings,
        listings,
        listingsLoading,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        signIn,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        resendVerification,
        logOut,
        refreshSettings,
        refreshListings,
        notify,
        toast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
