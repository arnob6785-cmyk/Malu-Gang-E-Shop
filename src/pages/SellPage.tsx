import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { MessageCircle, ShieldCheck, Film } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { normalizeMediaList } from '../lib/storage';
import { MediaUploader } from '../components/MediaUploader';
import { SmartImage } from '../components/SmartMedia';
import {
  clampString,
  formatDate,
  formatMoney,
  roundMoney,
  SELL_STATUS_STYLE,
  toDate,
  validateSellRequestInput,
} from '../lib/validators';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { checkActionCooldown, sanitizeText } from '../lib/security';
import {
  CATEGORY_META,
  type ListingCategory,
  type MediaItem,
  type SellRequest,
  type SellRequestStatus,
} from '../types';

export function SellPage() {
  const { user, authReady, settings, signIn, notify } = useApp();

  const [sellerName, setSellerName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ListingCategory>('game_ids');
  const [game, setGame] = useState('PUBG Mobile');
  const [askingPrice, setAskingPrice] = useState('');
  const [accountInfo, setAccountInfo] = useState('');
  const [description, setDescription] = useState('');
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [myRequests, setMyRequests] = useState<SellRequest[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  useEffect(() => {
    if (user?.displayName && !sellerName) setSellerName(user.displayName);
  }, [user, sellerName]);

  const loadMyRequests = async () => {
    if (!user) {
      setMyRequests([]);
      return;
    }
    setLoadingMine(true);
    try {
      const q = query(
        collection(db, 'sellRequests'),
        where('sellerUid', '==', user.uid),
        limit(30)
      );
      const snap = await getDocs(q);
      const rows = snap.docs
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
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      setMyRequests(rows);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'sellRequests');
    } finally {
      setLoadingMine(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      void loadMyRequests();
    } else if (authReady) {
      setMyRequests([]);
    }
  }, [authReady, user?.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      await signIn();
      return;
    }

    if (!user.emailVerified) {
      setErrorMsg('Please sign in with a verified Google email to submit a listing.');
      return;
    }

    const parsedPrice = roundMoney(Number(askingPrice));
    const validationError = validateSellRequestInput({
      sellerName,
      sellerPhone,
      title,
      game,
      askingPrice: parsedPrice,
      description,
      accountInfo,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    if (checkActionCooldown('sell_request', 4000) > 0) {
      setErrorMsg('Please wait a few seconds before submitting another request.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'sellRequests'), {
        sellerUid: user.uid,
        sellerName: sanitizeText(clampString(sellerName, 80), 80),
        sellerPhone: sanitizeText(clampString(sellerPhone, 25), 25),
        title: sanitizeText(clampString(title, 100), 100),
        category,
        game: sanitizeText(clampString(game, 60), 60),
        askingPrice: parsedPrice,
        description: sanitizeText(clampString(description, 1200), 1200, true),
        accountInfo: sanitizeText(clampString(accountInfo, 300), 300),
        media: mediaItems,
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setAskingPrice('');
      setAccountInfo('');
      setDescription('');
      setMediaItems([]);
      notify('Submission sent to the admin desk for review.', 'success');
      await loadMyRequests();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'sellRequests');
    } finally {
      setSubmitting(false);
    }
  };

  const sellerWaHref = buildWhatsAppLink(
    settings.whatsappNumber,
    `Hello ${settings.storeName}, I want to sell my gaming asset (${CATEGORY_META[category].label}).`
  );

  return (
    <div className="mx-auto max-w-7xl px-5 sm:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink text-balance">
            Sell your gaming assets
          </h1>
          <p className="mt-4 text-sm sm:text-base text-ink-muted leading-relaxed">
            List your game IDs, supercars, X-Suits, UC stock, popularity packages, or rare items. Every submission is reviewed in our admin console and published directly to the marketplace upon verification.
          </p>

          <div className="mt-8 space-y-5 border-t border-line pt-8 text-sm text-ink-soft">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 text-accent mt-0.5 shrink-0" />
              <p className="leading-relaxed">
                <strong className="text-ink font-medium">Never enter passwords.</strong> Submit only public highlights, level, region, and bind type. Handover happens strictly via verified escrow.
              </p>
            </div>
            <div className="pt-2">
              <a
                href={sellerWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold text-on-whatsapp hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'var(--theme-whatsapp)' }}
              >
                <MessageCircle className="h-4 w-4" />
                Prefer to pitch on WhatsApp?
              </a>
            </div>
          </div>

          {user && (
            <div className="mt-10 border-t border-line pt-8">
              <h2 className="font-display text-lg font-semibold text-ink">
                Your submissions
              </h2>
              {loadingMine ? (
                <p className="mt-3 text-sm text-ink-subtle">Loading submissions...</p>
              ) : myRequests.length === 0 ? (
                <p className="mt-3 text-sm text-ink-subtle">
                  You haven&apos;t submitted any items to sell yet.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-line border border-line rounded-lg bg-panel">
                  {myRequests.map((req) => (
                    <div key={req.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-ink">{req.title}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {CATEGORY_META[req.category].label} · {req.game} · {formatDate(req.createdAt)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono tabular-nums text-sm text-ink">
                            {formatMoney(req.askingPrice, settings.currencySymbol)}
                          </p>
                          <p className={`text-xs capitalize ${SELL_STATUS_STYLE[req.status]}`}>
                            {req.status}
                          </p>
                        </div>
                      </div>
                      {req.media.length > 0 && (
                        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                          {req.media.map((m, idx) => (
                            <div
                              key={`${m.url}-${idx}`}
                              className="h-12 w-16 shrink-0 rounded overflow-hidden border border-line-strong bg-input"
                            >
                              {m.type === 'image' ? (
                                <SmartImage
                                  src={m.url}
                                  alt={m.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center text-accent">
                                  <Film className="h-4 w-4" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      {req.adminNote && (
                        <p className="mt-2 pt-2 border-t border-line text-xs text-ink-muted">
                          Admin note: {req.adminNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-line bg-panel p-5 sm:p-8 space-y-5"
          >
            <h2 className="font-display text-xl font-semibold text-ink pb-4 border-b border-line">
              Asset submission form
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-ink-muted mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  maxLength={80}
                  placeholder="Full name"
                  className="w-full h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1.5">WhatsApp / Phone</label>
                <input
                  type="tel"
                  required
                  value={sellerPhone}
                  onChange={(e) => setSellerPhone(e.target.value)}
                  maxLength={25}
                  placeholder="+880 1XXX-XXXXXX"
                  className="w-full h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-ink-muted mb-1.5">Item Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="e.g. Level 78 PUBG Account with Pharaoh X-Suit & 12 Max Guns"
                className="w-full h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-ink-muted mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ListingCategory)}
                  className="w-full h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink focus:border-accent cursor-pointer"
                >
                  {(Object.keys(CATEGORY_META) as ListingCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1.5">Game</label>
                <input
                  type="text"
                  required
                  value={game}
                  onChange={(e) => setGame(e.target.value)}
                  maxLength={60}
                  placeholder="PUBG Mobile, Free Fire..."
                  className="w-full h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1.5">
                  Asking Price ({settings.currencySymbol})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={askingPrice}
                  onChange={(e) => setAskingPrice(e.target.value)}
                  placeholder="250"
                  className="w-full h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-ink-muted mb-1.5">
                Key Details (region, level, skins, bind type — NO passwords)
              </label>
              <input
                type="text"
                required
                value={accountInfo}
                onChange={(e) => setAccountInfo(e.target.value)}
                maxLength={300}
                placeholder="e.g. Global region, Level 75, single email bind, 3 supercar skins"
                className="w-full h-10 px-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-xs text-ink-muted mb-1.5">Full Description</label>
              <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1200}
                placeholder="List weapons, X-Suits, supercars, UC/gems quantity, popularity rank, and handover flexibility."
                className="w-full p-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
              />
            </div>

            <MediaUploader
              items={mediaItems}
              onChange={setMediaItems}
              userId={user?.uid}
              isPublic={false}
              onRequireAuth={signIn}
              label="Showcase Photos & Videos (optional)"
            />

            {errorMsg && <p className="text-xs text-[var(--status-rose)]">{errorMsg}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold text-on-accent bg-accent-bg rounded-md hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              {!user
                ? 'Sign In to Submit Asset'
                : submitting
                ? 'Submitting...'
                : 'Submit for Review'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
