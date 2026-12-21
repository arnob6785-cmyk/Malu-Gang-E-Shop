import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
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
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshListings: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toast: ToastMessage | null;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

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

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 4500);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const refreshSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'store'));
      if (snap.exists()) {
        const d = snap.data();
        setSettings({
          storeName: String(d.storeName ?? DEFAULT_STORE_SETTINGS.storeName),
          tagline: String(d.tagline ?? DEFAULT_STORE_SETTINGS.tagline),
          whatsappNumber: String(d.whatsappNumber ?? DEFAULT_STORE_SETTINGS.whatsappNumber),
          currencySymbol: String(d.currencySymbol ?? DEFAULT_STORE_SETTINGS.currencySymbol),
          supportEmail: String(d.supportEmail ?? DEFAULT_STORE_SETTINGS.supportEmail),
          updatedAt: toDate(d.updatedAt),
        });
      }
    } catch {
      // Keep default settings if document does not exist yet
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

        // Sync private user profile if verified email exists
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
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in successfully.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        notify('Could not sign in with Google. Please try again.', 'error');
      }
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
        signIn,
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
