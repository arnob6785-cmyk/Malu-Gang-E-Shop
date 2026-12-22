import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Inbox,
  Settings as SettingsIcon,
  Plus,
  Pencil,
  Trash2,
  MessageCircle,
  Check,
  X,
  Sparkles,
  Film,
  Upload,
  ShieldCheck,
  UserPlus,
  UserMinus,
} from 'lucide-react';
import { useApp, mapListingDoc } from '../context/AppContext';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { STARTER_CATALOG } from '../data/seedCatalog';
import { IMAGE_MAP } from '../lib/images';
import {
  FIREBASE_STORAGE_CONSOLE_URL,
  getVideoEmbedUrl,
  normalizeMediaList,
  uploadProductMedia,
} from '../lib/storage';
import { MediaUploader } from '../components/MediaUploader';
import {
  clampString,
  formatDate,
  formatMoney,
  LISTING_STATUS_STYLE,
  ORDER_STATUS_STYLE,
  roundMoney,
  SELL_STATUS_STYLE,
  toDate,
  validateListingPayload,
} from '../lib/validators';
import { buildWhatsAppLink } from '../lib/whatsapp';
import {
  CATEGORY_META,
  DEFAULT_LOGO_PATH,
  DEFAULT_STORE_SETTINGS,
  PAYMENT_METHOD_LABELS,
  type ImageKey,
  type Listing,
  type ListingCategory,
  type ListingStatus,
  type MediaItem,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type SellRequest,
  type SellRequestStatus,
} from '../types';

type AdminTab = 'overview' | 'inventory' | 'orders' | 'requests' | 'admins' | 'settings';

interface UserRow {
  uid: string;
  displayName: string;
  email: string;
  createdAt: Date | null;
}

interface AdminRow {
  uid: string;
  email: string;
  createdAt: Date | null;
}

interface ListingFormState {
  title: string;
  category: ListingCategory;
  game: string;
  price: string;
  stock: string;
  deliveryTime: string;
  description: string;
  highlightsText: string;
  imageKey: ImageKey;
  imageUrl: string;
  media: MediaItem[];
  featured: boolean;
  status: ListingStatus;
}

const EMPTY_FORM: ListingFormState = {
  title: '',
  category: 'game_ids',
  game: 'PUBG Mobile',
  price: '',
  stock: '1',
  deliveryTime: 'Escrow 1–2 hrs',
  description: '',
  highlightsText: '',
  imageKey: 'game_ids',
  imageUrl: '',
  media: [],
  featured: false,
  status: 'active',
};

export function AdminPage() {
  const {
    user,
    authReady,
    isAdmin,
    settings,
    signIn,
    resendVerification,
    logOut,
    refreshListings,
    refreshSettings,
    notify,
  } = useApp();
  const [checkingVerification, setCheckingVerification] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellRequests, setSellRequests] = useState<SellRequest[]>([]);
  const [usersList, setUsersList] = useState<UserRow[]>([]);
  const [adminsList, setAdminsList] = useState<AdminRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [updatingAdminUid, setUpdatingAdminUid] = useState<string | null>(null);

  // Inventory form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<ListingFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [savingForm, setSavingForm] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Filters
  const [orderFilter, setOrderFilter] = useState<OrderStatus | 'all'>('all');
  const [searchText, setSearchText] = useState('');

  // Store settings form
  const [storeName, setStoreName] = useState(settings.storeName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState('');
  const [heroKicker, setHeroKicker] = useState(settings.heroKicker);
  const [heroHeadline, setHeroHeadline] = useState(settings.heroHeadline);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [heroPrimaryCta, setHeroPrimaryCta] = useState(settings.heroPrimaryCta);
  const [heroSecondaryCta, setHeroSecondaryCta] = useState(settings.heroSecondaryCta);
  const [categoriesHeading, setCategoriesHeading] = useState(settings.categoriesHeading);
  const [categoriesSubtitle, setCategoriesSubtitle] = useState(settings.categoriesSubtitle);
  const [featuredHeading, setFeaturedHeading] = useState(settings.featuredHeading);
  const [featuredSubtitle, setFeaturedSubtitle] = useState(settings.featuredSubtitle);
  const [processHeading, setProcessHeading] = useState(settings.processHeading);
  const [processSubtitle, setProcessSubtitle] = useState(settings.processSubtitle);
  const [accentColor, setAccentColor] = useState(settings.accentColor);
  const [backgroundColor, setBackgroundColor] = useState(settings.backgroundColor);
  const [surfaceColor, setSurfaceColor] = useState(settings.surfaceColor);
  const [textColor, setTextColor] = useState(settings.textColor);
  const [storeNameColor, setStoreNameColor] = useState(settings.storeNameColor);
  const [whatsappColor, setWhatsappColor] = useState(settings.whatsappColor);
  const [showcaseVideoUrl, setShowcaseVideoUrl] = useState(settings.showcaseVideoUrl);
  const [showcaseVideoTitle, setShowcaseVideoTitle] = useState(settings.showcaseVideoTitle);
  const [showcaseVideoSubtitle, setShowcaseVideoSubtitle] = useState(settings.showcaseVideoSubtitle);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoUploadPct, setVideoUploadPct] = useState(0);
  const [videoError, setVideoError] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setStoreName(settings.storeName);
    setTagline(settings.tagline);
    setWhatsappNumber(settings.whatsappNumber);
    setCurrencySymbol(settings.currencySymbol);
    setSupportEmail(settings.supportEmail);
    setLogoUrl(settings.logoUrl);
    setHeroKicker(settings.heroKicker);
    setHeroHeadline(settings.heroHeadline);
    setHeroSubtitle(settings.heroSubtitle);
    setHeroPrimaryCta(settings.heroPrimaryCta);
    setHeroSecondaryCta(settings.heroSecondaryCta);
    setCategoriesHeading(settings.categoriesHeading);
    setCategoriesSubtitle(settings.categoriesSubtitle);
    setFeaturedHeading(settings.featuredHeading);
    setFeaturedSubtitle(settings.featuredSubtitle);
    setProcessHeading(settings.processHeading);
    setProcessSubtitle(settings.processSubtitle);
    setAccentColor(settings.accentColor);
    setBackgroundColor(settings.backgroundColor);
    setSurfaceColor(settings.surfaceColor);
    setTextColor(settings.textColor);
    setStoreNameColor(settings.storeNameColor);
    setWhatsappColor(settings.whatsappColor);
    setShowcaseVideoUrl(settings.showcaseVideoUrl);
    setShowcaseVideoTitle(settings.showcaseVideoTitle);
    setShowcaseVideoSubtitle(settings.showcaseVideoSubtitle);
  }, [settings]);

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [listSnap, orderSnap, reqSnap, usersSnap, adminsSnap] = await Promise.all([
        getDocs(query(collection(db, 'listings'), limit(200))),
        getDocs(query(collection(db, 'orders'), limit(200))),
        getDocs(query(collection(db, 'sellRequests'), limit(200))),
        getDocs(query(collection(db, 'users'), limit(200))),
        getDocs(query(collection(db, 'admins'), limit(100))),
      ]);

      setAllListings(
        listSnap.docs
          .map((d) => mapListingDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
      );

      setOrders(
        orderSnap.docs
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
          .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
      );

      setSellRequests(
        reqSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              sellerUid: String(data.sellerUid ?? ''),
              sellerName: String(data.sellerName ?? ''),
              sellerPhone: String(data.sellerPhone ?? ''),
              title: String(data.title ?? ''),
              category: (data.category as ListingCategory) ?? 'other',
              game: String(data.game ?? ''),
              askingPrice: Number(data.askingPrice ?? 0),
              description: String(data.description ?? ''),
              accountInfo: String(data.accountInfo ?? ''),
              media: normalizeMediaList(data.media),
              status: (data.status as SellRequestStatus) ?? 'pending',
              adminNote: String(data.adminNote ?? ''),
              createdAt: toDate(data.createdAt),
              updatedAt: toDate(data.updatedAt),
            };
          })
          .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
      );

      setUsersList(
        usersSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              displayName: String(data.displayName ?? ''),
              email: String(data.email ?? ''),
              createdAt: toDate(data.createdAt),
            };
          })
          .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
      );

      setAdminsList(
        adminsSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              email: String(data.email ?? ''),
              createdAt: toDate(data.createdAt),
            };
          })
          .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  const handleGrantAdmin = async (target: UserRow) => {
    const cleanEmail = clampString(target.email, 120);
    if (cleanEmail.length < 5) {
      notify('This account does not have a valid email address.', 'error');
      return;
    }
    setUpdatingAdminUid(target.uid);
    try {
      await setDoc(doc(db, 'admins', target.uid), {
        email: cleanEmail,
        createdAt: serverTimestamp(),
      });
      setAdminsList((prev) => [
        { uid: target.uid, email: cleanEmail, createdAt: new Date() },
        ...prev.filter((a) => a.uid !== target.uid),
      ]);
      notify(`${cleanEmail} now has admin access.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${target.uid}`);
    } finally {
      setUpdatingAdminUid(null);
    }
  };

  const handleRevokeAdmin = async (adminRow: AdminRow) => {
    if (adminRow.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      notify('The primary owner account cannot be removed here.', 'info');
      return;
    }
    if (user && adminRow.uid === user.uid) {
      notify('You cannot remove your own admin access while signed in.', 'info');
      return;
    }
    setUpdatingAdminUid(adminRow.uid);
    try {
      await deleteDoc(doc(db, 'admins', adminRow.uid));
      setAdminsList((prev) => prev.filter((a) => a.uid !== adminRow.uid));
      notify(`Admin access removed for ${adminRow.email}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `admins/${adminRow.uid}`);
    } finally {
      setUpdatingAdminUid(null);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdmin, loadAdminData]);

  // Metrics & Charts
  const metrics = useMemo(() => {
    const confirmedRevenue = orders
      .filter((o) => o.status === 'delivered' || o.status === 'confirmed')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingRevenue = orders
      .filter((o) => o.status === 'pending')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const activeListingsCount = allListings.filter((l) => l.status === 'active').length;
    const pendingRequestsCount = sellRequests.filter((r) => r.status === 'pending').length;

    const categoryTotals = new Map<string, number>();
    (Object.keys(CATEGORY_META) as ListingCategory[]).forEach((cat) => {
      categoryTotals.set(CATEGORY_META[cat].shortLabel, 0);
    });
    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) => {
        const key = CATEGORY_META[o.category]?.shortLabel ?? 'Other';
        categoryTotals.set(key, (categoryTotals.get(key) ?? 0) + o.totalAmount);
      });

    const categoryChart = Array.from(categoryTotals.entries()).map(([name, revenue]) => ({
      name,
      revenue: roundMoney(revenue),
    }));

    const dayBuckets = new Map<string, number>();
    orders
      .filter((o) => o.status === 'delivered' || o.status === 'confirmed')
      .forEach((o) => {
        const label = o.createdAt
          ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(o.createdAt)
          : 'Today';
        dayBuckets.set(label, roundMoney((dayBuckets.get(label) ?? 0) + o.totalAmount));
      });

    const trendChart = Array.from(dayBuckets.entries())
      .map(([date, revenue]) => ({ date, revenue }))
      .reverse();

    return {
      confirmedRevenue: roundMoney(confirmedRevenue),
      pendingRevenue: roundMoney(pendingRevenue),
      activeListingsCount,
      pendingRequestsCount,
      categoryChart,
      trendChart,
    };
  }, [orders, allListings, sellRequests]);

  const handleSeedCatalog = async () => {
    if (!user || !isAdmin || seeding) return;
    setSeeding(true);
    try {
      for (const item of STARTER_CATALOG) {
        await addDoc(collection(db, 'listings'), {
          title: item.title,
          category: item.category,
          game: item.game,
          price: item.price,
          stock: item.stock,
          deliveryTime: item.deliveryTime,
          description: item.description,
          highlights: item.highlights,
          imageKey: item.imageKey,
          imageUrl: '',
          media: [],
          featured: item.featured,
          status: 'active',
          sellerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      notify('Starter catalog published (8 verified listings).', 'success');
      await Promise.all([loadAdminData(), refreshListings()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'listings');
    } finally {
      setSeeding(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (item: Listing) => {
    setEditingId(item.id);
    setFormState({
      title: item.title,
      category: item.category,
      game: item.game,
      price: String(item.price),
      stock: String(item.stock),
      deliveryTime: item.deliveryTime,
      description: item.description,
      highlightsText: item.highlights.join('\n'),
      imageKey: item.imageKey,
      imageUrl: item.imageUrl,
      media: item.media,
      featured: item.featured,
      status: item.status,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setFormError('');

    const highlights = formState.highlightsText
      .split('\n')
      .map((s) => clampString(s, 120))
      .filter(Boolean)
      .slice(0, 8);

    const price = roundMoney(Number(formState.price));
    const stock = Math.max(0, Math.floor(Number(formState.stock)));

    const validationError = validateListingPayload({
      title: formState.title,
      category: formState.category,
      game: formState.game,
      price,
      stock,
      deliveryTime: formState.deliveryTime,
      description: formState.description,
      highlights,
      imageKey: formState.imageKey,
      imageUrl: formState.imageUrl,
      status: formState.status,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSavingForm(true);
    try {
      const baseData = {
        title: clampString(formState.title, 100),
        category: formState.category,
        game: clampString(formState.game, 60),
        price,
        stock,
        deliveryTime: clampString(formState.deliveryTime, 40),
        description: clampString(formState.description, 1200),
        highlights,
        imageKey: formState.imageKey,
        imageUrl: clampString(formState.imageUrl, 500),
        media: formState.media,
        featured: formState.featured,
        status: formState.status,
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, 'listings', editingId), baseData);
        notify('Listing updated.', 'success');
      } else {
        await addDoc(collection(db, 'listings'), {
          ...baseData,
          sellerId: user.uid,
          createdAt: serverTimestamp(),
        });
        notify('New listing published.', 'success');
      }

      setFormOpen(false);
      await Promise.all([loadAdminData(), refreshListings()]);
    } catch (error) {
      handleFirestoreError(error, editingId ? OperationType.UPDATE : OperationType.CREATE, 'listings');
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteListing = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'listings', id));
      notify('Listing deleted.', 'info');
      await Promise.all([loadAdminData(), refreshListings()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `listings/${id}`);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
      notify(`Order marked as ${status}.`, 'success');
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      notify('Order removed.', 'info');
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
    }
  };

  const handleUpdateSellRequest = async (
    reqId: string,
    status: SellRequestStatus,
    adminNote: string
  ) => {
    try {
      await updateDoc(doc(db, 'sellRequests', reqId), {
        status,
        adminNote: clampString(adminNote, 400),
        updatedAt: serverTimestamp(),
      });
      notify(`Submission updated (${status}).`, 'success');
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `sellRequests/${reqId}`);
    }
  };

  const handlePublishSellRequest = async (req: SellRequest) => {
    if (!user || !isAdmin) return;
    try {
      await addDoc(collection(db, 'listings'), {
        title: clampString(req.title, 100),
        category: req.category,
        game: clampString(req.game, 60),
        price: roundMoney(req.askingPrice),
        stock: 1,
        deliveryTime: 'Escrow 1–2 hrs',
        description: clampString(req.description, 1200),
        highlights: [clampString(req.accountInfo, 120)],
        imageKey: CATEGORY_META[req.category]?.imageKey ?? 'vault',
        imageUrl: '',
        media: req.media,
        featured: false,
        status: 'active',
        sellerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'sellRequests', req.id), {
        status: 'listed',
        adminNote: 'Verified and published to marketplace.',
        updatedAt: serverTimestamp(),
      });

      notify('Approved and published to marketplace!', 'success');
      await Promise.all([loadAdminData(), refreshListings()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'listings');
    }
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setLogoError('');
    if (!file.type.startsWith('image/')) {
      setLogoError('Please choose a PNG, JPG, or WebP logo image.');
      return;
    }
    setLogoUploading(true);
    try {
      const uploaded = await uploadProductMedia({ file, userId: user.uid });
      setLogoUrl(uploaded.url);
      notify('Logo uploaded. Click Save Settings to apply it.', 'success');
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleShowcaseVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setVideoError('');
    if (!file.type.startsWith('video/')) {
      setVideoError('Please choose an MP4, WebM, or MOV video file.');
      return;
    }
    setVideoUploading(true);
    setVideoUploadPct(0);
    try {
      const uploaded = await uploadProductMedia({
        file,
        userId: user.uid,
        onProgress: (pct) => setVideoUploadPct(pct),
      });
      setShowcaseVideoUrl(uploaded.url);
      notify('Video uploaded. Click Save All Store Settings to publish it on the homepage.', 'success');
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setVideoUploading(false);
    }
  };

  const handleResetThemeColors = () => {
    setAccentColor(DEFAULT_STORE_SETTINGS.accentColor);
    setBackgroundColor(DEFAULT_STORE_SETTINGS.backgroundColor);
    setSurfaceColor(DEFAULT_STORE_SETTINGS.surfaceColor);
    setTextColor(DEFAULT_STORE_SETTINGS.textColor);
    setStoreNameColor(DEFAULT_STORE_SETTINGS.storeNameColor);
    setWhatsappColor(DEFAULT_STORE_SETTINGS.whatsappColor);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedWa = whatsappNumber.replace(/\D/g, '');
    if (cleanedWa.length < 7 || cleanedWa.length > 20) {
      notify('Enter a valid WhatsApp number with country code (digits only, 7–20).', 'error');
      return;
    }
    const cleanLogo = logoUrl.trim();
    if (
      cleanLogo &&
      !cleanLogo.startsWith('https://') &&
      !cleanLogo.startsWith('/assets/') &&
      !cleanLogo.startsWith('/src/assets/')
    ) {
      notify('Logo URL must start with https:// or /assets/.', 'error');
      return;
    }
    const cleanVideo = showcaseVideoUrl.trim();
    if (
      cleanVideo &&
      !cleanVideo.startsWith('https://') &&
      !cleanVideo.startsWith('/assets/') &&
      !cleanVideo.startsWith('/src/assets/')
    ) {
      notify('Showcase video URL must start with https://.', 'error');
      return;
    }
    const validHex = (val: string, fallback: string) =>
      /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;

    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'store'), {
        storeName: clampString(storeName, 80),
        tagline: clampString(tagline, 160),
        whatsappNumber: cleanedWa,
        currencySymbol: clampString(currencySymbol, 8) || '$',
        supportEmail: clampString(supportEmail, 120),
        logoUrl: clampString(cleanLogo, 600),
        heroKicker: clampString(heroKicker, 120),
        heroHeadline: clampString(heroHeadline, 140),
        heroSubtitle: clampString(heroSubtitle, 280),
        heroPrimaryCta: clampString(heroPrimaryCta, 40),
        heroSecondaryCta: clampString(heroSecondaryCta, 40),
        categoriesHeading: clampString(categoriesHeading, 100),
        categoriesSubtitle: clampString(categoriesSubtitle, 200),
        featuredHeading: clampString(featuredHeading, 100),
        featuredSubtitle: clampString(featuredSubtitle, 200),
        processHeading: clampString(processHeading, 100),
        processSubtitle: clampString(processSubtitle, 240),
        accentColor: validHex(accentColor, DEFAULT_STORE_SETTINGS.accentColor),
        backgroundColor: validHex(backgroundColor, DEFAULT_STORE_SETTINGS.backgroundColor),
        surfaceColor: validHex(surfaceColor, DEFAULT_STORE_SETTINGS.surfaceColor),
        textColor: validHex(textColor, DEFAULT_STORE_SETTINGS.textColor),
        storeNameColor: validHex(storeNameColor, DEFAULT_STORE_SETTINGS.storeNameColor),
        whatsappColor: validHex(whatsappColor, DEFAULT_STORE_SETTINGS.whatsappColor),
        showcaseVideoUrl: clampString(cleanVideo, 600),
        showcaseVideoTitle: clampString(showcaseVideoTitle, 120),
        showcaseVideoSubtitle: clampString(showcaseVideoSubtitle, 240),
        updatedAt: serverTimestamp(),
      });
      await refreshSettings();
      notify('Store branding, video, homepage copy, and colors saved.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/store');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authReady) {
    return <div className="p-16 text-center text-sm text-[#9CA3AF]">Checking credentials...</div>;
  }

  const handleRefreshVerification = async () => {
    if (!user) return;
    setCheckingVerification(true);
    try {
      await user.reload();
      const freshUser = auth.currentUser;
      if (freshUser?.emailVerified) {
        await freshUser.getIdToken(true);
        notify('Email verified. Opening admin console...', 'success');
        window.location.reload();
      } else {
        notify('Email is not verified yet. Open the link in your inbox, then try again.', 'info');
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not refresh verification status.', 'error');
    } finally {
      setCheckingVerification(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#F3F4F6]">Admin console</h1>
        <p className="mt-3 text-sm text-[#9CA3AF]">
          Sign in with your administrator email and password or Google account to control listings, orders, sell requests, revenue, branding, and WhatsApp settings.
        </p>
        <button
          type="button"
          onClick={() => void signIn()}
          className="mt-7 px-6 py-3 text-sm font-semibold text-[#0B0C0F] bg-accent hover:bg-accent-hover rounded-md cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    const isUnverifiedAdminEmail =
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && !user.emailVerified;

    if (isUnverifiedAdminEmail) {
      return (
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <h1 className="font-display text-3xl font-semibold text-[#F3F4F6]">
            Verify your admin email
          </h1>
          <p className="mt-3 text-sm text-[#9CA3AF]">
            You are signed in as <span className="text-[#F3F4F6]">{user.email}</span>. For security, please confirm the verification link sent to your inbox before accessing the admin console.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void resendVerification()}
              className="px-5 py-2.5 text-sm font-semibold text-[#0B0C0F] bg-accent hover:bg-accent-hover rounded-md cursor-pointer"
            >
              Send Verification Email
            </button>
            <button
              type="button"
              disabled={checkingVerification}
              onClick={() => void handleRefreshVerification()}
              className="px-5 py-2.5 text-sm font-medium text-[#F3F4F6] border border-[#2C313A] rounded-md hover:border-[#4B5563] cursor-pointer disabled:opacity-60"
            >
              {checkingVerification ? 'Checking...' : "I've Verified — Refresh"}
            </button>
            <button
              type="button"
              onClick={() => void logOut()}
              className="px-4 py-2.5 text-sm font-medium text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
          <p className="mt-5 text-xs text-[#6B7280]">
            Tip: Signing in with Continue with Google using {BOOTSTRAP_ADMIN_EMAIL} verifies automatically.
          </p>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#F3F4F6]">Access restricted</h1>
        <p className="mt-3 text-sm text-[#9CA3AF]">
          Your account ({user.email}) does not have administrator permissions for this console.
        </p>
        <button
          type="button"
          onClick={() => void logOut()}
          className="mt-6 px-5 py-2.5 text-sm font-medium text-[#F3F4F6] border border-[#2C313A] rounded-md hover:border-[#4B5563] cursor-pointer"
        >
          Switch Account
        </button>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'all' && o.status !== orderFilter) return false;
    if (!searchText.trim()) return true;
    const q = searchText.trim().toLowerCase();
    return (
      o.listingTitle.toLowerCase().includes(q) ||
      o.buyerName.toLowerCase().includes(q) ||
      o.gamePlayerId.toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q)
    );
  });

  const adminUidSet = new Set(adminsList.map((a) => a.uid));
  const filteredUsers = usersList.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.trim().toLowerCase();
    return u.email.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q);
  });

  const navButtons: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'inventory', label: 'Inventory', icon: <Package className="h-4 w-4" />, count: allListings.length },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="h-4 w-4" />, count: orders.length },
    { id: 'requests', label: 'Sell Requests', icon: <Inbox className="h-4 w-4" />, count: metrics.pendingRequestsCount },
    { id: 'admins', label: 'Team & Admins', icon: <ShieldCheck className="h-4 w-4" />, count: adminsList.length + 1 },
    { id: 'settings', label: 'Store Settings', icon: <SettingsIcon className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6 sm:py-8 lg:py-10">
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Sidebar (horizontal scrollable tabs on mobile) */}
        <aside className="lg:w-60 shrink-0">
          <div className="lg:sticky lg:top-24">
            <p className="hidden lg:block px-3 pb-3 text-xs font-medium text-[#6B7280]">Admin Console</p>
            <div className="flex lg:flex-col gap-1.5 lg:gap-1 overflow-x-auto pb-2 lg:pb-0 -mx-1 px-1">
              {navButtons.map((btn) => {
                const active = tab === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setTab(btn.id)}
                    className={`shrink-0 lg:w-full flex items-center justify-between gap-2.5 px-3.5 lg:px-3 py-2.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#13151A] text-accent border border-accent/30'
                        : 'text-[#9CA3AF] border border-white/[0.06] lg:border-transparent hover:text-[#F3F4F6] hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      {btn.icon}
                      {btn.label}
                    </span>
                    {typeof btn.count === 'number' && btn.count > 0 && (
                      <span className="font-mono tabular-nums text-[11px] sm:text-xs text-[#6B7280]">
                        {btn.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Panel */}
        <div className="flex-1 min-w-0">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-white/[0.08] mb-6 sm:mb-8">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F3F4F6]">
                {navButtons.find((n) => n.id === tab)?.label}
              </h1>
              <p className="mt-1 text-xs text-[#6B7280]">
                Signed in as {user.email}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {allListings.length === 0 && !loading && (
                <button
                  type="button"
                  onClick={() => void handleSeedCatalog()}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-accent border border-accent/40 rounded-md hover:bg-accent/10 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {seeding ? 'Loading Catalog...' : 'Load Starter Catalog'}
                </button>
              )}
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 sm:py-2 text-xs font-semibold text-[#0B0C0F] bg-accent rounded-md hover:bg-accent-hover cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Add Listing
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-sm text-[#9CA3AF]">Loading console data...</div>
          ) : tab === 'overview' ? (
            <div className="space-y-8">
              {/* 4-Column KPI Row */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 sm:p-5 rounded-lg bg-[#13151A] border border-white/[0.08]">
                  <p className="text-xs text-[#9CA3AF]">Confirmed Revenue</p>
                  <p className="mt-2 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-accent">
                    {formatMoney(metrics.confirmedRevenue, settings.currencySymbol)}
                  </p>
                </div>
                <div className="p-5 rounded-lg bg-[#13151A] border border-white/[0.08]">
                  <p className="text-xs text-[#9CA3AF]">Pending Revenue</p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-[#F3F4F6]">
                    {formatMoney(metrics.pendingRevenue, settings.currencySymbol)}
                  </p>
                </div>
                <div className="p-5 rounded-lg bg-[#13151A] border border-white/[0.08]">
                  <p className="text-xs text-[#9CA3AF]">Active Listings</p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-[#F3F4F6]">
                    {metrics.activeListingsCount}
                  </p>
                </div>
                <div className="p-5 rounded-lg bg-[#13151A] border border-white/[0.08]">
                  <p className="text-xs text-[#9CA3AF]">Pending Sell Requests</p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-[#F3F4F6]">
                    {metrics.pendingRequestsCount}
                  </p>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="p-6 rounded-lg bg-[#13151A] border border-white/[0.08]">
                  <h2 className="font-display text-base font-semibold text-[#F3F4F6] mb-5">
                    Revenue by category
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metrics.categoryChart}>
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                          contentStyle={{
                            background: '#0B0C0F',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: 6,
                            fontSize: 12,
                          }}
                          formatter={(val) => formatMoney(Number(val ?? 0), settings.currencySymbol)}
                        />
                        <Bar dataKey="revenue" fill={settings.accentColor} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-lg bg-[#13151A] border border-white/[0.08]">
                  <h2 className="font-display text-base font-semibold text-[#F3F4F6] mb-5">
                    Confirmed revenue trend
                  </h2>
                  <div className="h-64 w-full">
                    {metrics.trendChart.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-sm text-[#6B7280] text-center">
                        Confirm or deliver an order to populate trend data.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={metrics.trendChart}>
                          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                          <XAxis dataKey="date" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{
                              background: '#0B0C0F',
                              border: '1px solid rgba(255,255,255,0.12)',
                              borderRadius: 6,
                              fontSize: 12,
                            }}
                            formatter={(val) => formatMoney(Number(val ?? 0), settings.currencySymbol)}
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke={settings.accentColor}
                            fill={settings.accentColor}
                            fillOpacity={0.18}
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F3F4F6]">Recent orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs text-accent hover:text-accent-hover cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="p-6 text-sm text-[#6B7280]">No orders placed yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/[0.06] text-xs text-[#9CA3AF]">
                        <tr>
                          <th className="py-3 px-6 font-medium">Order</th>
                          <th className="py-3 px-4 font-medium">Buyer</th>
                          <th className="py-3 px-4 font-medium">Item</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-6 font-medium text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {orders.slice(0, 6).map((o) => (
                          <tr key={o.id} className="hover:bg-white/[0.02]">
                            <td className="py-3 px-6 font-mono text-xs text-[#D1D5DB]">
                              #{o.id.slice(0, 8).toUpperCase()}
                            </td>
                            <td className="py-3 px-4 text-[#F3F4F6]">{o.buyerName}</td>
                            <td className="py-3 px-4 text-[#9CA3AF] truncate max-w-[240px]">
                              {o.listingTitle}
                            </td>
                            <td className={`py-3 px-4 text-xs capitalize ${ORDER_STATUS_STYLE[o.status]}`}>
                              {o.status}
                            </td>
                            <td className="py-3 px-6 font-mono tabular-nums text-right text-[#F3F4F6]">
                              {formatMoney(o.totalAmount, settings.currencySymbol)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : tab === 'inventory' ? (
            <div className="rounded-lg bg-[#13151A] border border-white/[0.08] overflow-hidden">
              {allListings.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-sm text-[#9CA3AF]">
                    Your catalog is currently empty. Add your first item or load the starter showcase.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-white/[0.08] text-xs text-[#9CA3AF]">
                      <tr>
                        <th className="py-3.5 px-5 font-medium">Item</th>
                        <th className="py-3.5 px-4 font-medium">Category</th>
                        <th className="py-3.5 px-4 font-medium text-right">Price</th>
                        <th className="py-3.5 px-4 font-medium text-right">Stock</th>
                        <th className="py-3.5 px-4 font-medium">Status</th>
                        <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {allListings.map((item) => (
                        <tr key={item.id} className="hover:bg-white/[0.02]">
                          <td className="py-3.5 px-5">
                            <p className="font-medium text-[#F3F4F6] max-w-[260px] truncate">{item.title}</p>
                            <p className="text-xs text-[#6B7280]">
                              {item.game}
                              {item.featured ? ' · Featured' : ''}
                              {item.media.length > 0 ? ` · ${item.media.length} media` : ''}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#9CA3AF]">
                            {CATEGORY_META[item.category].label}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#F3F4F6]">
                            {formatMoney(item.price, settings.currencySymbol)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#D1D5DB]">
                            {item.stock}
                          </td>
                          <td className={`py-3.5 px-4 text-xs capitalize ${LISTING_STATUS_STYLE[item.status]}`}>
                            {item.status}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                aria-label="Edit listing"
                                className="h-8 w-8 inline-flex items-center justify-center rounded text-[#9CA3AF] hover:text-accent hover:bg-white/5 cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteListing(item.id)}
                                aria-label="Delete listing"
                                className="h-8 w-8 inline-flex items-center justify-center rounded text-[#9CA3AF] hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : tab === 'orders' ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(['all', 'pending', 'confirmed', 'delivered', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md cursor-pointer whitespace-nowrap ${
                        orderFilter === st
                          ? 'bg-accent text-[#0B0C0F]'
                          : 'bg-[#13151A] text-[#9CA3AF] border border-white/[0.08] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search buyer, UID, or item..."
                  className="h-9 px-3 text-xs bg-[#13151A] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-accent sm:w-64"
                />
              </div>

              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] overflow-hidden">
                {filteredOrders.length === 0 ? (
                  <p className="p-10 text-center text-sm text-[#6B7280]">No orders match this filter.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/[0.08] text-xs text-[#9CA3AF]">
                        <tr>
                          <th className="py-3.5 px-5 font-medium">Order</th>
                          <th className="py-3.5 px-4 font-medium">Buyer</th>
                          <th className="py-3.5 px-4 font-medium">Item / UID</th>
                          <th className="py-3.5 px-4 font-medium text-right">Total</th>
                          <th className="py-3.5 px-4 font-medium">Status</th>
                          <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {filteredOrders.map((o) => {
                          const buyerWa = buildWhatsAppLink(
                            o.buyerPhone,
                            `Hello ${o.buyerName}, regarding your order #${o.id.slice(0, 8).toUpperCase()} for ${o.listingTitle}.`
                          );
                          return (
                            <tr key={o.id} className="hover:bg-white/[0.02]">
                              <td className="py-3.5 px-5">
                                <p className="font-mono text-xs text-[#F3F4F6]">#{o.id.slice(0, 8).toUpperCase()}</p>
                                <p className="text-xs text-[#6B7280]">{formatDate(o.createdAt)}</p>
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="text-sm text-[#F3F4F6]">{o.buyerName}</p>
                                <p className="text-xs text-[#6B7280] font-mono">{o.buyerPhone}</p>
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="text-sm text-[#D1D5DB] max-w-[220px] truncate">
                                  {o.listingTitle} (x{o.quantity})
                                </p>
                                <p className="text-xs text-[#6B7280] font-mono">
                                  UID: {o.gamePlayerId} · {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#F3F4F6]">
                                {formatMoney(o.totalAmount, settings.currencySymbol)}
                              </td>
                              <td className="py-3.5 px-4">
                                <select
                                  value={o.status}
                                  onChange={(e) =>
                                    void handleUpdateOrderStatus(o.id, e.target.value as OrderStatus)
                                  }
                                  className={`h-8 px-2 text-xs bg-[#0B0C0F] border border-white/10 rounded cursor-pointer ${ORDER_STATUS_STYLE[o.status]}`}
                                >
                                  <option value="pending">Pending</option>
                                  <option value="confirmed">Confirmed</option>
                                  <option value="delivered">Delivered</option>
                                  <option value="cancelled">Cancelled</option>
                                </select>
                              </td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <a
                                    href={buyerWa}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Message buyer on WhatsApp"
                                    className="h-8 w-8 inline-flex items-center justify-center rounded hover:bg-white/5"
                                    style={{ color: 'var(--theme-whatsapp)' }}
                                  >
                                    <MessageCircle className="h-4 w-4" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteOrder(o.id)}
                                    aria-label="Delete order"
                                    className="h-8 w-8 inline-flex items-center justify-center rounded text-[#9CA3AF] hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : tab === 'requests' ? (
            <div className="space-y-4">
              {sellRequests.length === 0 ? (
                <div className="p-12 rounded-lg bg-[#13151A] border border-white/[0.08] text-center text-sm text-[#6B7280]">
                  No seller submissions yet. Gamers can submit their IDs and items on the Sell Item page.
                </div>
              ) : (
                sellRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-6 rounded-lg bg-[#13151A] border border-white/[0.08] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                          <span>{CATEGORY_META[req.category].label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{req.game}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(req.createdAt)}</span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-semibold text-[#F3F4F6]">
                          {req.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#9CA3AF]">
                          Seller: {req.sellerName} · <span className="font-mono">{req.sellerPhone}</span>
                        </p>
                      </div>
                      <div className="sm:text-right">
                        <p className="font-mono tabular-nums text-xl font-semibold text-accent">
                          {formatMoney(req.askingPrice, settings.currencySymbol)}
                        </p>
                        <p className={`text-xs capitalize font-medium ${SELL_STATUS_STYLE[req.status]}`}>
                          {req.status}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-[#D1D5DB] leading-relaxed">{req.description}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      Highlights: <span className="text-[#D1D5DB]">{req.accountInfo}</span>
                    </p>

                    {req.media.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                        {req.media.map((m, idx) => (
                          <a
                            key={`${m.url}-${idx}`}
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group relative aspect-[4/3] rounded overflow-hidden border border-white/10 bg-[#0B0C0F]"
                          >
                            {m.type === 'image' ? (
                              <img
                                src={m.url}
                                alt={m.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="h-full w-full flex flex-col items-center justify-center text-accent p-2">
                                <Film className="h-4 w-4" />
                                <span className="mt-1 text-[10px] text-[#9CA3AF]">Video</span>
                              </div>
                            )}
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center gap-2.5">
                      {req.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handlePublishSellRequest(req)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B0C0F] bg-accent rounded-md hover:bg-accent-hover cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve & Publish
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateSellRequest(
                                req.id,
                                'rejected',
                                'Unable to list right now. Please contact WhatsApp desk for details.'
                              )
                            }
                            className="px-3.5 py-2 text-xs font-medium text-rose-400 border border-rose-400/30 rounded-md hover:bg-rose-400/10 cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <a
                        href={buildWhatsAppLink(
                          req.sellerPhone,
                          `Hello ${req.sellerName}, regarding your sell submission "${req.title}" on ${settings.storeName}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#052E16] rounded-md hover:opacity-90 transition-opacity"
                        style={{ backgroundColor: 'var(--theme-whatsapp)' }}
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Chat Seller
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveSettings} className="max-w-3xl space-y-6">
              {/* Branding & Logo */}
              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] p-6 space-y-5">
                <h2 className="font-display text-lg font-semibold text-[#F3F4F6] pb-3 border-b border-white/[0.08]">
                  Branding & Logo
                </h2>

                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  <div className="h-16 w-28 rounded-md bg-white p-2 flex items-center justify-center shrink-0">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Store logo preview"
                        referrerPolicy="no-referrer"
                        className="max-h-12 max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-gray-500">No logo</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0B0C0F] rounded-md cursor-pointer hover:opacity-90" style={{ backgroundColor: 'var(--theme-accent)' }}>
                        <Upload className="h-3.5 w-3.5" />
                        {logoUploading ? 'Uploading...' : 'Upload Logo'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleLogoFileUpload}
                          className="hidden"
                          disabled={logoUploading}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setLogoUrl(DEFAULT_LOGO_PATH)}
                        className="px-3 py-2 text-xs text-[#9CA3AF] border border-white/15 rounded-md hover:text-white cursor-pointer"
                      >
                        Reset Default Logo
                      </button>
                    </div>
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Or paste https:// logo URL"
                      maxLength={600}
                      className="w-full h-9 px-3 text-xs bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                    {logoError && (
                      <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300 space-y-1">
                        <p>{logoError}</p>
                        {logoError.includes('Firebase Storage') && (
                          <a
                            href={FIREBASE_STORAGE_CONSOLE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block font-medium text-accent underline underline-offset-2"
                          >
                            Open Firebase Storage Console →
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">
                      Store Name (optional — leave blank to hide)
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Leave blank to show logo only"
                      maxLength={80}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Support Email</label>
                    <input
                      type="email"
                      required
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      maxLength={120}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Store Tagline (Footer)</label>
                  <input
                    type="text"
                    required
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    maxLength={160}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">
                      WhatsApp Hotline (digits with country code)
                    </label>
                    <input
                      type="text"
                      required
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ''))}
                      placeholder="8801700000000"
                      maxLength={20}
                      className="w-full h-10 px-3 text-sm font-mono bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Currency Symbol</label>
                    <input
                      type="text"
                      required
                      value={currencySymbol}
                      onChange={(e) => setCurrencySymbol(e.target.value)}
                      placeholder="$ or ৳"
                      maxLength={8}
                      className="w-full h-10 px-3 text-sm font-mono bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                </div>
              </div>

              {/* Homepage Texts */}
              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#F3F4F6] pb-3 border-b border-white/[0.08]">
                  Homepage Texts
                </h2>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Hero Small Kicker</label>
                  <input
                    type="text"
                    value={heroKicker}
                    onChange={(e) => setHeroKicker(e.target.value)}
                    maxLength={120}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Hero Main Headline</label>
                  <input
                    type="text"
                    value={heroHeadline}
                    onChange={(e) => setHeroHeadline(e.target.value)}
                    maxLength={140}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Hero Subtitle</label>
                  <textarea
                    rows={2}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    maxLength={280}
                    className="w-full p-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Primary Hero Button</label>
                    <input
                      type="text"
                      value={heroPrimaryCta}
                      onChange={(e) => setHeroPrimaryCta(e.target.value)}
                      maxLength={40}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Secondary Hero Button</label>
                    <input
                      type="text"
                      value={heroSecondaryCta}
                      onChange={(e) => setHeroSecondaryCta(e.target.value)}
                      maxLength={40}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Categories Heading</label>
                    <input
                      type="text"
                      value={categoriesHeading}
                      onChange={(e) => setCategoriesHeading(e.target.value)}
                      maxLength={100}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Categories Subtitle</label>
                    <input
                      type="text"
                      value={categoriesSubtitle}
                      onChange={(e) => setCategoriesSubtitle(e.target.value)}
                      maxLength={200}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Featured Heading</label>
                    <input
                      type="text"
                      value={featuredHeading}
                      onChange={(e) => setFeaturedHeading(e.target.value)}
                      maxLength={100}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Featured Subtitle</label>
                    <input
                      type="text"
                      value={featuredSubtitle}
                      onChange={(e) => setFeaturedSubtitle(e.target.value)}
                      maxLength={200}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Escrow Section Heading</label>
                    <input
                      type="text"
                      value={processHeading}
                      onChange={(e) => setProcessHeading(e.target.value)}
                      maxLength={100}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Escrow Section Subtitle</label>
                    <input
                      type="text"
                      value={processSubtitle}
                      onChange={(e) => setProcessSubtitle(e.target.value)}
                      maxLength={240}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6]"
                    />
                  </div>
                </div>
              </div>

              {/* Homepage Video Section (under Featured Listings) */}
              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] p-4 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">
                      Homepage Video Section
                    </h2>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">
                      Shown under Featured Listings only when a video is added. Leave empty to hide this section.
                    </p>
                  </div>
                  {showcaseVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setShowcaseVideoUrl('')}
                      className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer self-start sm:self-auto"
                    >
                      Remove Video
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0B0C0F] bg-accent rounded-md cursor-pointer hover:bg-accent-hover">
                    <Upload className="h-3.5 w-3.5" />
                    {videoUploading ? `Uploading ${videoUploadPct}%...` : 'Upload Video'}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={handleShowcaseVideoUpload}
                      className="hidden"
                      disabled={videoUploading}
                    />
                  </label>
                  <span className="text-xs text-[#6B7280]">MP4, WebM, MOV (max 50 MB)</span>
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">
                    Or paste any video link (YouTube, Shorts, Vimeo, or direct MP4 URL)
                  </label>
                  <input
                    type="url"
                    value={showcaseVideoUrl}
                    onChange={(e) => setShowcaseVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or https://.../video.mp4"
                    maxLength={600}
                    className="w-full h-10 px-3 text-xs bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-accent"
                  />
                </div>

                {videoError && (
                  <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300 space-y-1">
                    <p>{videoError}</p>
                    {videoError.includes('Firebase Storage') && (
                      <a
                        href={FIREBASE_STORAGE_CONSOLE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block font-medium text-accent underline underline-offset-2"
                      >
                        Open Firebase Storage Console →
                      </a>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Text on Top of Video — Title</label>
                    <input
                      type="text"
                      value={showcaseVideoTitle}
                      onChange={(e) => setShowcaseVideoTitle(e.target.value)}
                      placeholder="e.g. Watch Live Account Showcases"
                      maxLength={120}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1.5">Text on Top of Video — Subtitle</label>
                    <input
                      type="text"
                      value={showcaseVideoSubtitle}
                      onChange={(e) => setShowcaseVideoSubtitle(e.target.value)}
                      placeholder="Optional short caption"
                      maxLength={240}
                      className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-accent"
                    />
                  </div>
                </div>

                {showcaseVideoUrl.trim().startsWith('https://') && (
                  <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-white/10 bg-black">
                    {getVideoEmbedUrl(showcaseVideoUrl.trim()) ? (
                      <iframe
                        src={getVideoEmbedUrl(showcaseVideoUrl.trim()) ?? undefined}
                        title="Showcase video preview"
                        className="h-full w-full border-0"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={showcaseVideoUrl.trim()}
                        controls
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    )}
                    {(showcaseVideoTitle.trim() || showcaseVideoSubtitle.trim()) && (
                      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 via-black/40 to-transparent p-4">
                        {showcaseVideoTitle.trim() && (
                          <p className="font-display text-sm sm:text-lg font-semibold text-white">
                            {showcaseVideoTitle}
                          </p>
                        )}
                        {showcaseVideoSubtitle.trim() && (
                          <p className="text-xs text-gray-200 mt-0.5">{showcaseVideoSubtitle}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Theme Colors */}
              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                  <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Theme Colors</h2>
                  <button
                    type="button"
                    onClick={handleResetThemeColors}
                    className="text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
                  >
                    Reset Default Colors
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { label: 'Accent (all buttons, hovers & yellow UI)', value: accentColor, set: setAccentColor },
                    { label: 'Store Name Color', value: storeNameColor, set: setStoreNameColor },
                    { label: 'Page Background', value: backgroundColor, set: setBackgroundColor },
                    { label: 'Card Surface', value: surfaceColor, set: setSurfaceColor },
                    { label: 'Primary Text', value: textColor, set: setTextColor },
                    { label: 'WhatsApp Green', value: whatsappColor, set: setWhatsappColor },
                  ].map((field) => (
                    <div key={field.label} className="space-y-1.5">
                      <label className="block text-xs text-[#9CA3AF]">{field.label}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={/^#[0-9a-fA-F]{6}$/.test(field.value) ? field.value : '#000000'}
                          onChange={(e) => field.set(e.target.value)}
                          className="h-10 w-12 rounded border border-white/15 bg-transparent cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={field.value}
                          onChange={(e) => field.set(e.target.value)}
                          maxLength={7}
                          className="flex-1 h-10 px-3 text-xs font-mono bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-[#0B0C0F] bg-accent hover:bg-accent-hover rounded-md disabled:opacity-50 cursor-pointer"
              >
                {savingSettings ? 'Saving...' : 'Save All Store Settings'}
              </button>
            </form>
          )}

          {/* TEAM & ADMINS */}
          {!loading && tab === 'admins' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F3F4F6]">
                    Team &amp; Admins
                  </h1>
                  <p className="text-sm text-[#9CA3AF] mt-1 max-w-2xl">
                    Give a tester or staff member admin access using their own Google or email account—no need to share your personal Gmail or password. You can remove their access anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadAdminData()}
                  className="px-4 py-2 text-xs font-medium text-[#F3F4F6] border border-white/15 rounded-md hover:border-white/30 cursor-pointer shrink-0"
                >
                  Refresh List
                </button>
              </div>

              {/* Current Admins */}
              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">
                  Current Administrators
                </h2>

                <div className="divide-y divide-white/[0.06]">
                  <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#F3F4F6]">{BOOTSTRAP_ADMIN_EMAIL}</p>
                      <p className="text-xs text-[#9CA3AF]">Primary owner account</p>
                    </div>
                    <span className="text-xs font-medium text-accent">Owner</span>
                  </div>

                  {adminsList.map((adminRow) => (
                    <div
                      key={adminRow.uid}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#F3F4F6]">{adminRow.email}</p>
                        <p className="text-xs text-[#9CA3AF]">
                          Added {adminRow.createdAt ? formatDate(adminRow.createdAt) : 'recently'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={updatingAdminUid === adminRow.uid || adminRow.uid === user.uid}
                        onClick={() => void handleRevokeAdmin(adminRow)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F87171] border border-[#F87171]/30 rounded-md hover:bg-[#F87171]/10 disabled:opacity-40 cursor-pointer self-start sm:self-auto"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        {updatingAdminUid === adminRow.uid ? 'Removing...' : 'Remove Admin'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Admin from Signed-In Users */}
              <div className="rounded-lg bg-[#13151A] border border-white/[0.08] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">
                      Grant Admin Access
                    </h2>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">
                      Ask the person to sign in once on your site with their own verified Google or email account, then click Make Admin below.
                    </p>
                  </div>
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search email or name..."
                    className="h-9 w-full sm:w-64 px-3 text-xs bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] placeholder:text-[#6B7280]"
                  />
                </div>

                {filteredUsers.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#9CA3AF]">
                    No matching signed-in accounts yet. Have your tester sign in first, then click Refresh List.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {filteredUsers.map((row) => {
                      const isOwner = row.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
                      const alreadyAdmin = isOwner || adminUidSet.has(row.uid);
                      return (
                        <div
                          key={row.uid}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-medium text-[#F3F4F6]">
                              {row.displayName || row.email}
                            </p>
                            <p className="text-xs text-[#9CA3AF]">{row.email}</p>
                          </div>
                          {alreadyAdmin ? (
                            <span className="text-xs font-medium text-[#34D399]">
                              {isOwner ? 'Owner' : 'Admin'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={updatingAdminUid === row.uid}
                              onClick={() => void handleGrantAdmin(row)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B0C0F] bg-accent hover:bg-accent-hover rounded-md disabled:opacity-50 cursor-pointer self-start sm:self-auto"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              {updatingAdminUid === row.uid ? 'Granting...' : 'Make Admin'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Listing Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-lg border border-white/15 bg-[#13151A] my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">
                {editingId ? 'Edit listing' : 'Add new listing'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close dialog"
                className="h-8 w-8 inline-flex items-center justify-center rounded text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveListing} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Title</label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                  maxLength={100}
                  className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) => {
                      const cat = e.target.value as ListingCategory;
                      setFormState((s) => ({
                        ...s,
                        category: cat,
                        imageKey: CATEGORY_META[cat].imageKey,
                      }));
                    }}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                  >
                    {(Object.keys(CATEGORY_META) as ListingCategory[]).map((cat) => (
                      <option key={cat} value={cat}>{CATEGORY_META[cat].label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Game</label>
                  <input
                    type="text"
                    required
                    value={formState.game}
                    onChange={(e) => setFormState((s) => ({ ...s, game: e.target.value }))}
                    maxLength={60}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState((s) => ({ ...s, status: e.target.value as ListingStatus }))}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                  >
                    <option value="active">Active</option>
                    <option value="sold">Sold</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Price ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formState.price}
                    onChange={(e) => setFormState((s) => ({ ...s, price: e.target.value }))}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Stock</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formState.stock}
                    onChange={(e) => setFormState((s) => ({ ...s, stock: e.target.value }))}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Delivery Time</label>
                  <input
                    type="text"
                    required
                    value={formState.deliveryTime}
                    onChange={(e) => setFormState((s) => ({ ...s, deliveryTime: e.target.value }))}
                    maxLength={40}
                    className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                  />
                </div>
              </div>

              <MediaUploader
                items={formState.media}
                onChange={(next) => setFormState((s) => ({ ...s, media: next }))}
                userId={user?.uid}
                onRequireAuth={signIn}
                label="Product Photos & Videos (all categories supported)"
              />

              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Fallback Studio Cover Artwork</label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(Object.keys(IMAGE_MAP) as ImageKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormState((s) => ({ ...s, imageKey: key }))}
                      className={`relative aspect-[4/3] rounded overflow-hidden border cursor-pointer ${
                        formState.imageKey === key ? 'border-accent' : 'border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={IMAGE_MAP[key]} alt={key} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Custom Cover Image URL (optional https://)</label>
                <input
                  type="url"
                  value={formState.imageUrl}
                  onChange={(e) => setFormState((s) => ({ ...s, imageUrl: e.target.value }))}
                  placeholder="Leave empty to use uploaded cover or selected studio artwork"
                  className="w-full h-10 px-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Description</label>
                <textarea
                  rows={3}
                  required
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  maxLength={1200}
                  className="w-full p-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Highlights (one per line, max 8)</label>
                <textarea
                  rows={3}
                  value={formState.highlightsText}
                  onChange={(e) => setFormState((s) => ({ ...s, highlightsText: e.target.value }))}
                  placeholder={'Clean email bind\nDirect UID transfer\nEscrow protected'}
                  className="w-full p-3 text-sm bg-[#0B0C0F] border border-white/10 rounded-md text-[#F3F4F6] focus:border-accent"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-[#D1D5DB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.featured}
                  onChange={(e) => setFormState((s) => ({ ...s, featured: e.target.checked }))}
                  className="accent-accent"
                />
                Feature on homepage
              </label>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <div className="pt-4 border-t border-white/[0.08] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#9CA3AF] border border-white/15 rounded-md hover:text-[#F3F4F6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="px-5 py-2 text-sm font-semibold text-[#0B0C0F] bg-accent rounded-md hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
                >
                  {savingForm ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
