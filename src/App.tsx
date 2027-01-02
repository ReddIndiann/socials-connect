import { useState, useEffect, useRef } from 'react';
import { LandingPage } from './components/LandingPage';
import { ProfileBuilder } from './components/ProfileBuilder';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PublicProfileView } from './components/PublicProfileView';
import { AdminOrders } from './components/AdminOrders';
import { AuthPage } from './components/AuthPage';
import { ElekenLanding } from './components/eleken-ui/ElekenLanding';
import { SupportModal } from './components/SupportModal';
import { BrandLogo, BrandMark } from './components/BrandLogo';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, increment, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { DEFAULT_PROFILE, NFC_PRODUCTS } from './data/mockProfiles';
import { AppSettingsConfig, CardOrder, CardPricingConfig, NfcProduct, OrderStatus, SupportMessage, SupportMessageStatus, UserProfile } from './types';
import { isReservedHandle } from './utils/handles';

const CORE_ADMIN_EMAILS = ['a@gmail.com', 'eazzzyconnect@gmail.com'];
const HANDLE_COOLDOWN_DAYS = 30;
const HANDLE_COOLDOWN_MS = HANDLE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

const DEFAULT_PRICING: CardPricingConfig = {
  currency: 'GH₵',
  prices: {
    'plain-white': '150',
    'plain-black': '180',
    'custom-logo': '250',
  },
  disabledIds: [],
  deliveryNote: 'No payment needed now — our team will confirm and you pay on delivery.',
  deliveryFee: '0',
};

const DEFAULT_APP_SETTINGS: AppSettingsConfig = {
  nfcBaseUrl: 'https://eazzzyconnect.com',
  defaultTheme: 'minimal',
  defaultPhotoLayout: 'small-circle',
  acceptingOrders: true,
  pausedOrdersMessage: 'We are temporarily restocking NFC cards. Please check back soon!',
  supportWhatsapp: '',
  supportEmail: 'contact@eazzzyconnect.com',
  adminEmails: [...CORE_ADMIN_EMAILS],
};

function normalizeAdminEmails(list?: string[]): string[] {
  const cleaned = (list || [])
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([...CORE_ADMIN_EMAILS, ...cleaned]));
}

function applyPricingToProducts(config: CardPricingConfig): NfcProduct[] {
  const currency = (config.currency || 'GH₵').trim();
  return NFC_PRODUCTS.map((p) => {
    const raw = (config.prices?.[p.id] ?? '').trim();
    if (!raw) return p;
    const formatted = currency ? `${currency} ${raw}` : raw;
    return { ...p, price: formatted };
  });
}

type View = 'landing' | 'onboarding' | 'builder' | 'tap' | 'auth' | 'admin' | 'eleken';

type AppUser = {
  id: string;
  email: string;
  displayName: string;
};

function isDemoProfile(p: UserProfile | null | undefined): boolean {
  if (!p) return false;
  return (
    p.displayName === DEFAULT_PROFILE.displayName &&
    (p.bio === DEFAULT_PROFILE.bio || p.avatarUrl === DEFAULT_PROFILE.avatarUrl)
  );
}

function createFreshProfile(
  displayName: string,
  defaults?: Pick<AppSettingsConfig, 'defaultTheme' | 'defaultPhotoLayout'>
): UserProfile {
  return {
    ...DEFAULT_PROFILE,
    displayName,
    handle: '',
    headline: '',
    location: '',
    bio: '',
    spotlightLabel: 'Visit my website',
    spotlightUrl: '',
    avatarUrl: '',
    coverUrl: '',
    theme: defaults?.defaultTheme ?? DEFAULT_APP_SETTINGS.defaultTheme,
    photoLayout: defaults?.defaultPhotoLayout ?? DEFAULT_APP_SETTINGS.defaultPhotoLayout,
    links: [],
  };
}

function parsePublicHandleFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const queryHandle = new URLSearchParams(window.location.search).get('u');
  if (queryHandle?.trim()) return queryHandle.trim().toLowerCase();

  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (!path || path.includes('/')) return null;
  const slug = path.toLowerCase();
  if (isReservedHandle(slug) || slug.includes('.')) return null;
  return slug;
}

function serializeProfileForDirtyCheck(p: UserProfile): string {
  const { nfcTaps: _taps, linkClicks: _linkClicks, ...rest } = p;
  void _taps;
  void _linkClicks;
  return JSON.stringify({
    ...rest,
    links: (p.links || []).map(({ clicks: _clicks, ...l }) => {
      void _clicks;
      return l;
    }),
  });
}

async function findActiveUserProfile(
  uid: string,
  email?: string | null
): Promise<UserProfile | null> {
  const qOwner = query(collection(db, 'profiles'), where('ownerId', '==', uid));
  const ownerSnap = await getDocs(qOwner);
  const ownedDoc = ownerSnap.docs.find((d) => !(d.data() as UserProfile).redirectTo);
  if (ownedDoc) {
    return ownedDoc.data() as UserProfile;
  }

  const normalizedEmail = (email || '').trim().toLowerCase();
  if (normalizedEmail) {
    const qEmail = query(collection(db, 'profiles'), where('ownerEmail', '==', normalizedEmail));
    const emailSnap = await getDocs(qEmail);
    const linkedDoc = emailSnap.docs.find((d) => !(d.data() as UserProfile).redirectTo);
    if (linkedDoc) {
      const data = linkedDoc.data() as UserProfile;
      // Auto-bind ownerId to this user's Firebase UID so future loads are instant
      try {
        await updateDoc(doc(db, 'profiles', linkedDoc.id), { ownerId: uid });
      } catch {
        // non-fatal if rules restrict update
      }
      return { ...data, ownerId: uid };
    }
  }

  return null;
}

export function App() {
  const [activePublicHandle, setActivePublicHandle] = useState<string | null>(() =>
    parsePublicHandleFromLocation()
  );

  const isAdminPath =
    typeof window !== 'undefined' && window.location.pathname === '/admin';

  const [view, setView] = useState<View>(() => {
    if (parsePublicHandleFromLocation()) return 'tap';
    if (isAdminPath) return 'admin';
    if (typeof window !== 'undefined') {
      if (new URLSearchParams(window.location.search).get('view') === 'eleken') {
        return 'eleken';
      }
      const saved = (localStorage.getItem('eazzzy_view') ||
        sessionStorage.getItem('eazzzy_view')) as View | null;
      if (saved && ['landing', 'onboarding', 'builder', 'admin'].includes(saved)) {
        return saved;
      }
    }
    return 'landing';
  });
  const [profile, setProfile] = useState<UserProfile>(() => {
    const initialPublic = parsePublicHandleFromLocation();
    try {
      const raw = localStorage.getItem('taplink_profile');
      const parsed = raw ? (JSON.parse(raw) as UserProfile) : null;
      const isLegacyOrDemo =
        parsed &&
        (parsed.handle === 'alexrivera' ||
          parsed.displayName === 'Alex Rivera' ||
          isDemoProfile(parsed));
      const saved = isLegacyOrDemo ? null : parsed;
      if (parsed && !saved) {
        localStorage.removeItem('taplink_profile');
      }
      if (initialPublic) {
        if (saved && saved.handle === initialPublic) return saved;
        return { ...DEFAULT_PROFILE, handle: initialPublic };
      }
      return saved ?? DEFAULT_PROFILE;
    } catch {
      return initialPublic ? { ...DEFAULT_PROFILE, handle: initialPublic } : DEFAULT_PROFILE;
    }
  });

  const [loadingPublicProfile, setLoadingPublicProfile] = useState(
    Boolean(parsePublicHandleFromLocation())
  );
  const [publicProfileNotFound, setPublicProfileNotFound] = useState(false);
  const [savedHandle, setSavedHandle] = useState<string>(() => {
    try {
      return localStorage.getItem('taplink_saved_handle') || '';
    } catch {
      return '';
    }
  });
  const [lastSavedProfileJson, setLastSavedProfileJson] = useState<string | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authReady, setAuthReady] = useState(false);

  // Persist current view across refreshes & keep browser URL synced with /admin
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (view !== 'admin' && window.location.pathname === '/admin') {
      window.history.replaceState({}, '', '/');
    }
    if (view !== 'tap' && view !== 'auth') {
      try {
        localStorage.setItem('eazzzy_view', view);
        sessionStorage.setItem('eazzzy_view', view);
      } catch {
        // ignore storage quota errors
      }
    }
  }, [view]);

  // Persist in-progress profile edits across refreshes (never persist demo data or public tap views)
  useEffect(() => {
    if (typeof window === 'undefined' || activePublicHandle || !user?.id || isDemoProfile(profile)) {
      return;
    }
    try {
      localStorage.setItem('taplink_profile', JSON.stringify(profile));
      localStorage.setItem('taplink_profile_owner', user.id);
    } catch {
      // ignore storage quota errors
    }
  }, [profile, activePublicHandle, user?.id]);

  useEffect(() => {
    if (!activePublicHandle) return;
    let cancelled = false;
    setPublicProfileNotFound(false);
    const loadPublic = async () => {
      try {
        let currentHandle = activePublicHandle.trim().toLowerCase();
        let found = false;
        for (let hop = 0; hop < 4; hop++) {
          const ref = doc(db, 'profiles', currentHandle);
          const snap = await getDoc(ref);
          if (cancelled) return;
          if (!snap.exists()) break;
          const data = snap.data() as UserProfile & { redirectTo?: string };
          if (data.redirectTo && data.redirectTo !== currentHandle) {
            currentHandle = data.redirectTo.trim().toLowerCase();
            continue;
          }
          found = true;
          setProfile(data);
          if (typeof document !== 'undefined' && data.displayName) {
            document.title = `${data.displayName} — eazzzyconnect`;
          }
          updateDoc(ref, { nfcTaps: increment(1) }).catch(() => { });
          if (
            typeof window !== 'undefined' &&
            currentHandle !== activePublicHandle.trim().toLowerCase()
          ) {
            window.history.replaceState({}, '', `/?u=${currentHandle}`);
          }
          break;
        }
        if (!cancelled && !found) {
          setPublicProfileNotFound(true);
        }
      } catch {
        // ignore fetch errors
      } finally {
        if (!cancelled) setLoadingPublicProfile(false);
      }
    };
    void loadPublic();
    return () => {
      cancelled = true;
    };
  }, [activePublicHandle]);

  const handleSaveProfile = async (updated: UserProfile) => {
    const handle = updated.handle.trim().toLowerCase();
    if (!handle || handle.length < 2) {
      throw new Error('Handle must be at least 2 characters.');
    }
    if (isReservedHandle(handle)) {
      throw new Error(`"@${handle}" is reserved. Please choose a different handle.`);
    }

    const previousHandle = savedHandle.trim().toLowerCase();
    const isRenamingHandle = Boolean(previousHandle && previousHandle !== handle);

    if (isRenamingHandle && updated.lastHandleChangeAt) {
      const elapsed = Date.now() - updated.lastHandleChangeAt;
      if (elapsed < HANDLE_COOLDOWN_MS) {
        const daysLeft = Math.max(1, Math.ceil((HANDLE_COOLDOWN_MS - elapsed) / (24 * 60 * 60 * 1000)));
        throw new Error(
          `You can change your handle once every ${HANDLE_COOLDOWN_DAYS} days. Try again in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}.`
        );
      }
    }

    const ref = doc(db, 'profiles', handle);
    const existing = await getDoc(ref);
    const existingData = existing.exists() ? (existing.data() as UserProfile) : null;
    if (existingData?.ownerId && existingData.ownerId !== user?.id) {
      throw new Error(`Handle "@${handle}" is already taken. Please choose another.`);
    }

    // Preserve live nfcTaps & link clicks from Firestore so editing never wipes tap counts
    let liveTaps = Math.max(existingData?.nfcTaps ?? 0, updated.nfcTaps ?? 0);
    let sourceLinksForClicks = existingData?.links || [];
    const mergedLinkClicks: Record<string, number> = {
      ...(updated.linkClicks || {}),
    };
    const mergeClickMap = (source?: Record<string, number>) => {
      if (!source) return;
      Object.entries(source).forEach(([k, v]) => {
        if (typeof v === 'number') {
          mergedLinkClicks[k] = Math.max(mergedLinkClicks[k] ?? 0, v);
        }
      });
    };
    mergeClickMap(existingData?.linkClicks);

    if (isRenamingHandle && previousHandle) {
      try {
        const oldSnap = await getDoc(doc(db, 'profiles', previousHandle));
        if (oldSnap.exists()) {
          const oldData = oldSnap.data() as UserProfile;
          liveTaps = Math.max(liveTaps, oldData.nfcTaps ?? 0);
          if (oldData.links?.length) sourceLinksForClicks = oldData.links;
          mergeClickMap(oldData.linkClicks);
        }
      } catch {
        // ignore lookup errors
      }
    }

    const clicksById = new Map(sourceLinksForClicks.map((l) => [l.id, l.clicks ?? 0]));
    const mergedLinks = (updated.links || []).map((l) => ({
      ...l,
      clicks: Math.max(l.clicks ?? 0, clicksById.get(l.id) ?? 0),
    }));

    const nextPreviousHandles = isRenamingHandle && previousHandle
      ? Array.from(new Set([...(updated.previousHandles || []), previousHandle])).filter(
          (h) => h !== handle
        )
      : updated.previousHandles;

    const { redirectTo: _ignoredRedirect, ...cleanUpdated } = updated;
    void _ignoredRedirect;
    const toSave: UserProfile = {
      ...cleanUpdated,
      handle,
      nfcTaps: liveTaps,
      ...(Object.keys(mergedLinkClicks).length > 0 ? { linkClicks: mergedLinkClicks } : {}),
      links: mergedLinks,
      ownerId: user?.id ?? '',
      ...(user?.email ? { ownerEmail: user.email.trim().toLowerCase() } : {}),
      ...(nextPreviousHandles?.length ? { previousHandles: nextPreviousHandles } : {}),
      ...(isRenamingHandle ? { lastHandleChangeAt: Date.now() } : {}),
    };

    // Strip undefined fields before writing to Firestore
    const firestorePayload = Object.fromEntries(
      Object.entries(toSave).filter(([, v]) => v !== undefined)
    );
    await setDoc(ref, firestorePayload);

    // Leave a lightweight redirect stub on the old handle so existing NFC cards & QR codes never break
    if (isRenamingHandle && previousHandle) {
      try {
        await setDoc(doc(db, 'profiles', previousHandle), {
          redirectTo: handle,
          ownerId: user?.id ?? '',
          updatedAt: Date.now(),
        });
      } catch {
        // Non-fatal if redirect stub write fails
      }
    }

    setSavedHandle(handle);
    setProfile(toSave);
    setLastSavedProfileJson(serializeProfileForDirtyCheck(toSave));
    try {
      localStorage.setItem('taplink_profile', JSON.stringify(toSave));
      localStorage.setItem('taplink_saved_handle', handle);
    } catch {
      // ignore storage quota errors
    }
  };
  const [orders, setOrders] = useState<CardOrder[]>(() => {
    try {
      const raw = localStorage.getItem('taplink_orders');
      return raw ? (JSON.parse(raw) as CardOrder[]) : [];
    } catch {
      return [];
    }
  });
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [previewMember, setPreviewMember] = useState<UserProfile | null>(null);
  const [pricingConfig, setPricingConfig] = useState<CardPricingConfig>(() => {
    try {
      const raw = localStorage.getItem('eazzzy_card_pricing');
      if (raw) {
        const parsed = JSON.parse(raw) as CardPricingConfig;
        if (parsed && parsed.prices) {
          return {
            currency: parsed.currency || DEFAULT_PRICING.currency,
            prices: { ...DEFAULT_PRICING.prices, ...parsed.prices },
            disabledIds: Array.isArray(parsed.disabledIds) ? parsed.disabledIds : [],
            deliveryNote: parsed.deliveryNote ?? DEFAULT_PRICING.deliveryNote,
          };
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_PRICING;
  });

  const [appSettings, setAppSettings] = useState<AppSettingsConfig>(() => {
    try {
      const raw = localStorage.getItem('eazzzy_app_settings');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettingsConfig>;
        return {
          ...DEFAULT_APP_SETTINGS,
          ...parsed,
          supportEmail: (parsed.supportEmail || '').trim() || DEFAULT_APP_SETTINGS.supportEmail,
          adminEmails: normalizeAdminEmails(parsed.adminEmails),
        };
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_APP_SETTINGS;
  });

  const appSettingsRef = useRef(appSettings);
  appSettingsRef.current = appSettings;

  // Subscribe to card pricing config in real time from Firestore
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'pricing'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<CardPricingConfig>;
          const merged: CardPricingConfig = {
            currency: data.currency || DEFAULT_PRICING.currency,
            prices: { ...DEFAULT_PRICING.prices, ...(data.prices || {}) },
            disabledIds: Array.isArray(data.disabledIds) ? data.disabledIds : [],
            deliveryNote: data.deliveryNote ?? DEFAULT_PRICING.deliveryNote,
            deliveryFee: data.deliveryFee ?? DEFAULT_PRICING.deliveryFee,
          };
          setPricingConfig(merged);
          try {
            localStorage.setItem('eazzzy_card_pricing', JSON.stringify(merged));
          } catch {
            // ignore storage quota errors
          }
        }
      },
      () => {
        // Fall back silently to cached/default pricing if settings doc is unreadable
      }
    );
    return () => unsub();
  }, []);

  // Subscribe to public general app settings in real time from Firestore
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'app'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<AppSettingsConfig>;
          setAppSettings((prev) => {
            const merged: AppSettingsConfig = {
              ...DEFAULT_APP_SETTINGS,
              ...data,
              nfcBaseUrl: (data.nfcBaseUrl || DEFAULT_APP_SETTINGS.nfcBaseUrl).replace(/\/+$/, ''),
              supportEmail: (data.supportEmail || '').trim() || DEFAULT_APP_SETTINGS.supportEmail,
              adminEmails: prev.adminEmails,
            };
            try {
              localStorage.setItem('eazzzy_app_settings', JSON.stringify(merged));
            } catch {
              // ignore storage quota errors
            }
            return merged;
          });
        }
      },
      () => {
        // Fall back silently to cached/default settings
      }
    );
    return () => unsub();
  }, []);

  // Subscribe to private admin allowlist (Firestore rules only permit reads for authorized admins)
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      doc(db, 'settings', 'admins'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { adminEmails?: string[] };
          setAppSettings((prev) => {
            const merged: AppSettingsConfig = {
              ...prev,
              adminEmails: normalizeAdminEmails(data.adminEmails),
            };
            try {
              localStorage.setItem('eazzzy_app_settings', JSON.stringify(merged));
            } catch {
              // ignore storage quota errors
            }
            return merged;
          });
        }
      },
      () => {
        // Expected permission-denied for non-admin users — keep defaults silently
      }
    );
    return () => unsub();
  }, [user]);

  const handleSavePricing = async (nextConfig: CardPricingConfig) => {
    const normalized: CardPricingConfig = {
      currency: nextConfig.currency.trim() || DEFAULT_PRICING.currency,
      prices: { ...DEFAULT_PRICING.prices, ...nextConfig.prices },
      disabledIds: Array.isArray(nextConfig.disabledIds) ? nextConfig.disabledIds : [],
      deliveryNote: (nextConfig.deliveryNote ?? '').trim() || DEFAULT_PRICING.deliveryNote,
      deliveryFee: (nextConfig.deliveryFee ?? '0').trim() || '0',
    };
    await setDoc(doc(db, 'settings', 'pricing'), normalized);
    setPricingConfig(normalized);
    try {
      localStorage.setItem('eazzzy_card_pricing', JSON.stringify(normalized));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleSaveAppSettings = async (nextSettings: AppSettingsConfig) => {
    const normalized: AppSettingsConfig = {
      nfcBaseUrl:
        (nextSettings.nfcBaseUrl || DEFAULT_APP_SETTINGS.nfcBaseUrl).trim().replace(/\/+$/, '') ||
        DEFAULT_APP_SETTINGS.nfcBaseUrl,
      defaultTheme: nextSettings.defaultTheme || DEFAULT_APP_SETTINGS.defaultTheme,
      defaultPhotoLayout: nextSettings.defaultPhotoLayout || DEFAULT_APP_SETTINGS.defaultPhotoLayout,
      acceptingOrders: nextSettings.acceptingOrders !== false,
      pausedOrdersMessage:
        nextSettings.pausedOrdersMessage.trim() || DEFAULT_APP_SETTINGS.pausedOrdersMessage,
      supportWhatsapp: nextSettings.supportWhatsapp.trim(),
      supportEmail: nextSettings.supportEmail.trim(),
      adminEmails: normalizeAdminEmails(nextSettings.adminEmails),
    };
    const { adminEmails, ...publicSettings } = normalized;
    await Promise.all([
      setDoc(doc(db, 'settings', 'app'), publicSettings),
      setDoc(doc(db, 'settings', 'admins'), { adminEmails }),
    ]);
    setAppSettings(normalized);
    try {
      localStorage.setItem('eazzzy_app_settings', JSON.stringify(normalized));
    } catch {
      // ignore storage quota errors
    }
  };

  const nfcProducts = applyPricingToProducts(pricingConfig);
  const isAdminEmail = (email?: string | null) =>
    Boolean(email && appSettings.adminEmails.includes(email.trim().toLowerCase()));
  const isCurrentUserAdmin = isAdminEmail(user?.email);

  // Subscribe to orders in real time from Firestore for Admin
  useEffect(() => {
    if (!user || !isCurrentUserAdmin) return;
    setOrdersLoading(true);
    setOrdersError('');
    const unsub = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const loaded = snap.docs.map((d) => d.data() as CardOrder);
        loaded.sort((a, b) => Number(b.id) - Number(a.id));
        setOrders(loaded);
        try {
          localStorage.setItem('taplink_orders', JSON.stringify(loaded));
        } catch {
          // ignore storage quota errors
        }
        setOrdersLoading(false);
      },
      (err) => {
        setOrdersError(
          err?.message || 'Could not load orders from Firestore. Check Firestore rules for the "orders" collection.'
        );
        setOrdersLoading(false);
      }
    );
    return () => unsub();
  }, [user, isCurrentUserAdmin]);

  // Subscribe to support messages in real time from Firestore for Admin
  useEffect(() => {
    if (!user || !isCurrentUserAdmin) {
      setSupportMessages([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'support_messages'),
      (snap) => {
        const loaded = snap.docs.map((d) => d.data() as SupportMessage);
        loaded.sort((a, b) => Number(b.id) - Number(a.id));
        setSupportMessages(loaded);
      },
      () => {
        // ignore if rules restrict support_messages
      }
    );
    return () => unsub();
  }, [user, isCurrentUserAdmin]);

  const handleSubmitSupportMessage = async (
    msg: Omit<SupportMessage, 'id' | 'status' | 'createdAt'>
  ) => {
    const newMsg: SupportMessage = {
      ...msg,
      id: Date.now().toString(),
      status: 'open',
      createdAt: new Date().toLocaleDateString(),
    };
    const payload = Object.fromEntries(
      Object.entries(newMsg).filter(([, v]) => v !== undefined)
    );
    await setDoc(doc(db, 'support_messages', newMsg.id), payload);
  };

  const handleUpdateSupportStatus = async (id: string, status: SupportMessageStatus) => {
    setSupportMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    try {
      await updateDoc(doc(db, 'support_messages', id), { status });
    } catch {
      // ignore if Firestore rules block
    }
  };

  const handleRequestCard = async (order: Omit<CardOrder, 'id' | 'status' | 'createdAt'>) => {
    const newOrder: CardOrder = {
      ...order,
      ...(user?.id ? { ownerId: user.id } : {}),
      id: Date.now().toString(),
      status: 'pending',
      createdAt: new Date().toLocaleDateString(),
    };
    // Remove undefined fields before writing to Firestore
    const firestorePayload = Object.fromEntries(
      Object.entries(newOrder).filter(([, v]) => v !== undefined)
    );
    await setDoc(doc(db, 'orders', newOrder.id), firestorePayload);
    const next = [newOrder, ...orders];
    setOrders(next);
    try {
      localStorage.setItem('taplink_orders', JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleUpdateOrder = async (id: string, patch: Partial<CardOrder>) => {
    const next = orders.map((o) => (o.id === id ? { ...o, ...patch } : o));
    setOrders(next);
    try {
      localStorage.setItem('taplink_orders', JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    try {
      const cleanedPatch = Object.fromEntries(
        Object.entries(patch).filter(([, v]) => v !== undefined)
      );
      await updateDoc(doc(db, 'orders', id), cleanedPatch);
    } catch (err: unknown) {
      setOrdersError(
        err instanceof Error ? err.message : 'Failed to update order in Firestore.'
      );
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: OrderStatus) => {
    const patch: Partial<CardOrder> = {
      status,
      ...(status === 'delivered' ? { deliveredAt: new Date().toLocaleDateString() } : {}),
    };
    await handleUpdateOrder(id, patch);
  };

  const handleDeleteOrder = async (id: string) => {
    const next = orders.filter((o) => o.id !== id);
    setOrders(next);
    try {
      localStorage.setItem('taplink_orders', JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    try {
      await deleteDoc(doc(db, 'orders', id));
    } catch (err: unknown) {
      setOrdersError(
        err instanceof Error ? err.message : 'Failed to delete order from Firestore.'
      );
    }
  };

  // Listen to Firebase auth state on mount
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const displayName =
          firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'User';
        setUser({
          id: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName,
        });

        let hasRealDraftForUser = false;
        try {
          const savedOwner = localStorage.getItem('taplink_profile_owner');
          const rawDraft = localStorage.getItem('taplink_profile');
          const parsedDraft = rawDraft ? (JSON.parse(rawDraft) as UserProfile) : null;
          hasRealDraftForUser =
            savedOwner === firebaseUser.uid &&
            Boolean(parsedDraft) &&
            !isDemoProfile(parsedDraft);
        } catch {
          hasRealDraftForUser = false;
        }

        if (!activePublicHandle) {
          try {
            const loaded = await findActiveUserProfile(firebaseUser.uid, firebaseUser.email);
            if (loaded) {
              setSavedHandle(loaded.handle);
              setLastSavedProfileJson(serializeProfileForDirtyCheck(loaded));
              try {
                localStorage.setItem('taplink_saved_handle', loaded.handle);
              } catch {
                // ignore storage quota errors
              }
              if (!hasRealDraftForUser) {
                setProfile(loaded);
                try {
                  localStorage.setItem('taplink_profile', JSON.stringify(loaded));
                  localStorage.setItem('taplink_profile_owner', firebaseUser.uid);
                } catch {
                  // ignore storage quota errors
                }
              }
            } else if (!hasRealDraftForUser) {
              setSavedHandle('');
              setLastSavedProfileJson(null);
              localStorage.removeItem('taplink_saved_handle');
              const fresh = createFreshProfile(
                firebaseUser.displayName ?? '',
                appSettingsRef.current
              );
              setProfile(fresh);
              try {
                localStorage.setItem('taplink_profile', JSON.stringify(fresh));
                localStorage.setItem('taplink_profile_owner', firebaseUser.uid);
              } catch {
                // ignore storage quota errors
              }
            }
          } catch {
            // If Firestore lookup fails, still never leave demo Kwame Mensah in onboarding/builder
            if (!hasRealDraftForUser) {
              setProfile((prev) =>
                isDemoProfile(prev)
                  ? createFreshProfile(firebaseUser.displayName ?? '', appSettingsRef.current)
                  : prev
              );
            }
          }
        }
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [activePublicHandle]);

  const handleAuth = async (u: AppUser) => {
    setUser(u);
    localStorage.setItem('taplink_profile_owner', u.id);
    try {
      const saved = await findActiveUserProfile(u.id, u.email);
      if (saved) {
        setSavedHandle(saved.handle);
        setProfile(saved);
        setLastSavedProfileJson(serializeProfileForDirtyCheck(saved));
        try {
          localStorage.setItem('taplink_profile', JSON.stringify(saved));
          localStorage.setItem('taplink_saved_handle', saved.handle);
        } catch {
          // ignore storage quota errors
        }
        localStorage.removeItem('eazzzy_onboarding_step');
        setView('builder');
        return;
      }
    } catch {
      // Fall through to onboarding if lookup fails
    }
    setSavedHandle('');
    setLastSavedProfileJson(null);
    localStorage.removeItem('taplink_saved_handle');
    const freshProfile = createFreshProfile(u.displayName || '', appSettingsRef.current);
    setProfile(freshProfile);
    try {
      localStorage.setItem('taplink_profile', JSON.stringify(freshProfile));
      localStorage.setItem('eazzzy_onboarding_step', '0');
    } catch {
      // ignore storage quota errors
    }
    setView('onboarding');
  };

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('taplink_profile');
    localStorage.removeItem('taplink_profile_owner');
    localStorage.removeItem('taplink_saved_handle');
    localStorage.removeItem('taplink_orders');
    localStorage.removeItem('eazzzy_view');
    localStorage.removeItem('eazzzy_onboarding_step');
    sessionStorage.removeItem('eazzzy_view');
    sessionStorage.removeItem('eazzzy_builder_section');
    if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
      window.history.replaceState({}, '', '/');
    }
    setSavedHandle('');
    setLastSavedProfileJson(null);
    setOrders([]);
    setProfile(DEFAULT_PROFILE);
    setUser(null);
    setView('landing');
  };

  const openBuilder = () => {
    setPreviewMember(null);
    if (!user) {
      setAuthMode('signup');
      setView('auth');
      return;
    }
    setView('builder');
  };

  const openOrderFlow = (cardId?: string) => {
    setPreviewMember(null);
    try {
      sessionStorage.setItem('eazzzy_builder_section', 'order');
      if (cardId) {
        sessionStorage.setItem('eazzzy_selected_card_id', cardId);
      }
    } catch {
      // ignore storage errors
    }
    if (!user) {
      setAuthMode('signup');
      setView('auth');
      return;
    }
    setView('builder');
  };

  const openLogin = () => {
    setPreviewMember(null);
    setAuthMode('login');
    setView('auth');
  };

  const goSection = (id: string) => {
    setView('landing');
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const isStandaloneTap = Boolean(activePublicHandle) && view === 'tap';
  const isAdminShell = view === 'admin' && isCurrentUserAdmin;
  const hasUnsavedChanges =
    Boolean(user) &&
    lastSavedProfileJson !== null &&
    serializeProfileForDirtyCheck(profile) !== lastSavedProfileJson;

  // While Firebase auth state or public profile is still loading
  if (!authReady || loadingPublicProfile) {
    if (loadingPublicProfile) {
      return (
        <div className="min-h-screen bg-[#F4F7FB] px-4 py-10 flex flex-col items-center">
          <div className="w-full max-w-md mx-auto flex flex-col items-center animate-pulse">
            <div className="h-24 w-24 rounded-full bg-[#D6E0EE]" />
            <div className="mt-4 h-6 w-40 rounded-lg bg-[#D6E0EE]" />
            <div className="mt-2 h-3.5 w-28 rounded bg-[#D6E0EE]" />
            <div className="mt-3 h-10 w-64 rounded-lg bg-[#D6E0EE]" />
            <div className="mt-6 h-12 w-full rounded-xl bg-[#D6E0EE]" />
            <div className="mt-5 w-full space-y-3">
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#F4F7FB] text-[#021849] flex flex-col items-center justify-center">
        <span className="text-xs text-[#4A5D7A]">Loading…</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef3f8] text-[#1a2332] flex flex-col">
      {/* Main Content */}
      <main id="main" className="flex-1">
        {view === 'landing' && (
          <LandingPage
            profile={user && profile.displayName ? profile : DEFAULT_PROFILE}
            products={nfcProducts}
            disabledProductIds={pricingConfig.disabledIds || []}
            deliveryNote={pricingConfig.deliveryNote}
            isSignedIn={Boolean(user)}
            onOpenBuilder={openBuilder}
            onLogin={openLogin}
            onOrderCard={openOrderFlow}
            onOpenSupport={() => setSupportOpen(true)}
            onSimulateTap={() => {
              setPreviewMember(null);
              setView('tap');
            }}
            onPreviewMember={(member) => {
              setPreviewMember(member);
              setView('tap');
            }}
          />
        )}
        {view === 'eleken' && <ElekenLanding />}
        {view === 'onboarding' && (
          <OnboardingWizard
            profile={profile}
            onChange={setProfile}
            onComplete={async () => {
              await handleSaveProfile(profile);
              localStorage.removeItem('eazzzy_onboarding_step');
              sessionStorage.removeItem('eazzzy_builder_section');
              setView('builder');
            }}
            onOrderCard={async () => {
              await handleSaveProfile(profile);
              localStorage.removeItem('eazzzy_onboarding_step');
              sessionStorage.setItem('eazzzy_builder_section', 'order');
              setView('builder');
            }}
          />
        )}

        {view === 'builder' &&
          (user ? (
            <ProfileBuilder
              profile={profile}
              savedHandle={savedHandle}
              hasUnsavedChanges={hasUnsavedChanges}
              products={nfcProducts}
              pricingConfig={pricingConfig}
              disabledProductIds={pricingConfig.disabledIds || []}
              deliveryNote={pricingConfig.deliveryNote}
              appSettings={appSettings}
              onChange={setProfile}
              onSave={() => handleSaveProfile(profile)}
              onSimulateTap={() => setView('tap')}
              onRequestCard={handleRequestCard}
              onRequireAuth={() => setView('auth')}
              onOpenSupport={() => setSupportOpen(true)}
              user={user}
            />
          ) : (
            <AuthPage
              onBack={() => setView('landing')}
              onAuth={handleAuth}
              initialMode={authMode}
            />
          ))}
        {view === 'admin' &&
          (isCurrentUserAdmin ? (
            <AdminOrders
              orders={orders}
              ordersLoading={ordersLoading}
              ordersError={ordersError}
              supportMessages={supportMessages}
              onUpdateSupportStatus={handleUpdateSupportStatus}
              pricingConfig={pricingConfig}
              appSettings={appSettings}
              onSavePricing={handleSavePricing}
              onSaveAppSettings={handleSaveAppSettings}
              onUpdateStatus={handleUpdateOrderStatus}
              onUpdateOrder={handleUpdateOrder}
              onDeleteOrder={handleDeleteOrder}
              onBackToSite={() => {
                if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
                  window.history.replaceState({}, '', '/');
                }
                setView('landing');
              }}
              onLogout={handleLogout}
            />
          ) : user ? (
            <div className="flex min-h-[calc(100dvh-56px)] items-center justify-center bg-[#eef3f8] px-4 py-12">
              <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
                <h1 className="text-xl font-bold tracking-tight text-[#0f172a]">
                  Admin Access Required
                </h1>
                <p className="mt-2 text-sm text-[#5c6778]">
                  You&apos;re still signed in as{' '}
                  <span className="font-semibold text-[#0f172a]">{user.displayName}</span> (
                  {user.email}). Only authorized admin accounts can open{' '}
                  <span className="font-mono-tech">/admin</span>.
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
                        window.history.replaceState({}, '', '/');
                      }
                      setView('builder');
                    }}
                    className="rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e293b] cursor-pointer"
                  >
                    Go to My Page
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                  >
                    Sign Out &amp; Switch Account
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <AuthPage
              onBack={() => {
                if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
                  window.history.replaceState({}, '', '/');
                }
                setView('landing');
              }}
              onAuth={async (u) => {
                let authorizedAdmin = isAdminEmail(u.email);
                if (!authorizedAdmin) {
                  try {
                    const adminSnap = await getDoc(doc(db, 'settings', 'admins'));
                    if (adminSnap.exists()) {
                      const list = normalizeAdminEmails(
                        (adminSnap.data() as { adminEmails?: string[] }).adminEmails
                      );
                      setAppSettings((prev) => ({ ...prev, adminEmails: list }));
                      authorizedAdmin = list.includes(u.email.trim().toLowerCase());
                    }
                  } catch {
                    // non-admin — permission-denied expected
                  }
                }
                if (authorizedAdmin) {
                  setUser(u);
                  setView('admin');
                } else {
                  if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
                    window.history.replaceState({}, '', '/');
                  }
                  void handleAuth(u);
                }
              }}
              initialMode="login"
            />
          ))}
        {view === 'tap' &&
          (isStandaloneTap && publicProfileNotFound ? (
            <div className="flex min-h-[100dvh] items-center justify-center bg-[#eef3f8] px-4 py-12">
              <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
                <div className="mx-auto mb-4 flex justify-center">
                  <BrandMark variant="black" className="h-12 w-12" />
                </div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#0f172a]">
                  @{activePublicHandle} isn&apos;t claimed yet
                </h1>
                <p className="mt-2 text-sm text-[#5c6778]">
                  We couldn&apos;t find a page for{' '}
                  <span className="font-mono-tech font-semibold text-[#0f172a]">
                    eazzzyconnect.com/{activePublicHandle}
                  </span>
                  . Want this handle for yourself?
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        window.history.replaceState({}, '', '/');
                      }
                      setActivePublicHandle(null);
                      setPublicProfileNotFound(false);
                      openBuilder();
                    }}
                    className="rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e293b] cursor-pointer"
                  >
                    Claim @{activePublicHandle}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        window.history.replaceState({}, '', '/');
                      }
                      setActivePublicHandle(null);
                      setPublicProfileNotFound(false);
                      setView('landing');
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                  >
                    Visit eazzzyconnect
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <PublicProfileView
              profile={previewMember ?? profile}
              nfcBaseUrl={appSettings.nfcBaseUrl}
              standalone={isStandaloneTap}
              backLabel={previewMember ? 'Back to home' : 'Back to builder'}
              onBackToBuilder={() => {
                if (previewMember) {
                  setPreviewMember(null);
                  setView('landing');
                } else {
                  setView('builder');
                }
              }}
            />
          ))}
        {view === 'auth' && (
          <AuthPage
            onBack={() => setView('landing')}
            onAuth={handleAuth}
            initialMode={authMode}
          />
        )}
      </main>

      {/* Footer */}
      {!isStandaloneTap && !isAdminShell && view !== 'auth' && (
        <footer
          className={
            view === 'landing'
              ? 'border-t border-white/10 bg-[#09090b] py-12 text-sm text-zinc-400'
              : 'border-t border-[#e6ebf2] bg-gray-100 py-10 text-sm text-[#5c6778]'
          }
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:flex-row sm:justify-between sm:px-6">
            <div>
              <BrandLogo variant={view === 'landing' ? 'white' : 'black'} size="sm" />
              <p className="mt-2 text-xs">© {new Date().getFullYear()} eazzzyconnect</p>
            </div>
            <div className="flex flex-wrap gap-10 sm:gap-12">
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    view === 'landing' ? 'text-white' : 'text-[#1a2332]'
                  }`}
                >
                  Product
                </p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  <button
                    type="button"
                    onClick={() => goSection('cards')}
                    className={
                      view === 'landing'
                        ? 'hover:text-white cursor-pointer'
                        : 'hover:text-[#1a2332] cursor-pointer'
                    }
                  >
                    NFC Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => goSection('features')}
                    className={
                      view === 'landing'
                        ? 'hover:text-white cursor-pointer'
                        : 'hover:text-[#1a2332] cursor-pointer'
                    }
                  >
                    Features
                  </button>
                  <button
                    type="button"
                    onClick={() => goSection('teams')}
                    className={
                      view === 'landing'
                        ? 'hover:text-white cursor-pointer'
                        : 'hover:text-[#1a2332] cursor-pointer'
                    }
                  >
                    For Teams
                  </button>
                  <button
                    type="button"
                    onClick={() => goSection('faq')}
                    className={
                      view === 'landing'
                        ? 'hover:text-white cursor-pointer'
                        : 'hover:text-[#1a2332] cursor-pointer'
                    }
                  >
                    FAQ
                  </button>
                  <button
                    type="button"
                    onClick={openBuilder}
                    className={
                      view === 'landing'
                        ? 'hover:text-white cursor-pointer'
                        : 'hover:text-[#1a2332] cursor-pointer'
                    }
                  >
                    Your page
                  </button>
                </div>
              </div>
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    view === 'landing' ? 'text-white' : 'text-[#1a2332]'
                  }`}
                >
                  Support
                </p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  <button
                    type="button"
                    onClick={() => setSupportOpen(true)}
                    className={
                      view === 'landing'
                        ? 'hover:text-white cursor-pointer'
                        : 'hover:text-[#1a2332] cursor-pointer'
                    }
                  >
                    Contact Support
                  </button>
                  {appSettings.supportWhatsapp && (
                    <a
                      href={`https://wa.me/${appSettings.supportWhatsapp.replace(/[^\d]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className={view === 'landing' ? 'hover:text-white' : 'hover:text-[#1a2332]'}
                    >
                      WhatsApp
                    </a>
                  )}
                  {appSettings.supportEmail && (
                    <a
                      href={`mailto:${appSettings.supportEmail}`}
                      className={view === 'landing' ? 'hover:text-white' : 'hover:text-[#1a2332]'}
                    >
                      {appSettings.supportEmail}
                    </a>
                  )}
                </div>
              </div>
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    view === 'landing' ? 'text-white' : 'text-[#1a2332]'
                  }`}
                >
                  Account
                </p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  {user ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className={
                        view === 'landing'
                          ? 'hover:text-white cursor-pointer'
                          : 'hover:text-[#1a2332] cursor-pointer'
                      }
                    >
                      Sign Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openLogin}
                      className={
                        view === 'landing'
                          ? 'hover:text-white cursor-pointer'
                          : 'hover:text-[#1a2332] cursor-pointer'
                      }
                    >
                      Log In
                    </button>
                  )}
                  {isCurrentUserAdmin && (
                    <button
                      type="button"
                      onClick={() => setView('admin')}
                      className={
                        view === 'landing'
                          ? 'hover:text-white cursor-pointer'
                          : 'hover:text-[#1a2332] cursor-pointer'
                      }
                    >
                      Admin Console{orders.length > 0 ? ` (${orders.length})` : ''}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </footer>
      )}

      <SupportModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
        appSettings={appSettings}
        user={user}
        handle={!isDemoProfile(profile) ? profile.handle : undefined}
        onSubmitMessage={handleSubmitSupportMessage}
      />
    </div>
  );
}

export default App;
