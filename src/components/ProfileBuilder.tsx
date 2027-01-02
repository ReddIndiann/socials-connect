import { useEffect, useState } from 'react';
import { collection, doc, getDoc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase';
import QRCode from 'qrcode';
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronRight, Copy, CreditCard, Download, Eye, Info, Layout, LifeBuoy, Link2, Loader2, Lock, Mail, MapPin, MessageCircle, Minus, Moon, Package, PauseCircle, Pencil, Phone, Plus, QrCode, Save, Share2, Sun, Trash2, Upload, User, Users, X } from 'lucide-react';
import { ALL_THEMES, NFC_PRODUCTS, THEME_STYLES } from '../data/mockProfiles';
import { AppSettingsConfig, CardOrder, CardPricingConfig, CardPrintStyle, NfcProduct, SocialLink, SocialPlatform, UserProfile, VisitorContact } from '../types';
import {
  CropTarget,
  ImageCropModal,
  getInitials,
  readImageFileForCrop,
} from './ImageCropModal';
import { BrandLogo } from './BrandLogo';
import { NfcCardPreview } from './NfcCardPreview';
import { AboutPage } from './PublicProfileView';
import { PLATFORM_META, SocialIcon } from './SocialIcon';
import { downloadCsv } from '../utils/csv';
import { isReservedHandle, normalizeAccentText } from '../utils/handles';

interface ProfileBuilderProps {
  profile: UserProfile;
  savedHandle?: string;
  hasUnsavedChanges?: boolean;
  products?: NfcProduct[];
  pricingConfig?: CardPricingConfig;
  disabledProductIds?: string[];
  deliveryNote?: string;
  appSettings?: AppSettingsConfig;
  onChange: (updated: UserProfile) => void;
  onSave: () => Promise<void> | void;
  onSimulateTap: () => void;
  onRequestCard: (order: Omit<CardOrder, 'id' | 'status' | 'createdAt'>) => Promise<void> | void;
  onRequireAuth: () => void;
  onOpenSupport?: () => void;
  user: { id: string; email: string; displayName: string } | null;
}

const PLATFORMS = Object.keys(PLATFORM_META) as SocialPlatform[];
const THEMES = ALL_THEMES;

function getDuplicateLinkIds(links: SocialLink[]): Set<string> {
  const byKey = new Map<string, string[]>();
  for (const link of links) {
    const normalized = (link.label.trim() || PLATFORM_META[link.platform].label).toLowerCase();
    const key = `${link.platform}::${normalized}`;
    const ids = byKey.get(key) ?? [];
    ids.push(link.id);
    byKey.set(key, ids);
  }
  const dupes = new Set<string>();
  for (const ids of byKey.values()) {
    if (ids.length > 1) {
      ids.slice(1).forEach((id) => dupes.add(id));
    }
  }
  return dupes;
}

export function ProfileBuilder({
  profile,
  savedHandle = '',
  hasUnsavedChanges = false,
  products = NFC_PRODUCTS,
  pricingConfig,
  disabledProductIds = [],
  deliveryNote,
  appSettings,
  onChange,
  onSave,
  onSimulateTap,
  onRequestCard,
  onRequireAuth,
  onOpenSupport,
  user,
}: ProfileBuilderProps) {
  void onSimulateTap;
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [cardLogoUrl, setCardLogoUrl] = useState<string>('');
  const [orderQuantity, setOrderQuantity] = useState<number>(1);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<CropTarget | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [pendingCrop, setPendingCrop] = useState<{
    src: string;
    width: number;
    height: number;
    target: CropTarget;
  } | null>(null);
  const [liveTaps, setLiveTaps] = useState<number>(profile.nfcTaps ?? 0);

  useEffect(() => {
    setLiveTaps(profile.nfcTaps ?? 0);
  }, [profile.nfcTaps]);

  useEffect(() => {
    if (!user || !profile.handle) return;
    const ref = doc(db, 'profiles', profile.handle.toLowerCase());
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<UserProfile>;
        if (typeof data.nfcTaps === 'number') {
          setLiveTaps(data.nfcTaps);
        }
      }
    });
    return () => unsub();
  }, [user, profile.handle]);
  const [suggestedHandles, setSuggestedHandles] = useState<string[]>([]);

  useEffect(() => {
    const raw = normalizeAccentText(profile.displayName || '').trim().toLowerCase();
    if (!raw || raw.length < 2) {
      setSuggestedHandles([]);
      return;
    }

    const parts = raw.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      setSuggestedHandles([]);
      return;
    }

    const joined = parts.join('');
    const dashed = parts.join('-');
    const underscored = parts.join('_');
    const candidates = Array.from(
      new Set([joined, dashed, underscored, `${joined}1`, `${joined}24`])
    ).filter((c) => c.length >= 2 && c !== profile.handle && !isReservedHandle(c));

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const checks = await Promise.all(
          candidates.map(async (handle) => {
            const snap = await getDoc(doc(db, 'profiles', handle));
            return snap.exists() ? null : handle;
          })
        );
        if (!cancelled) {
          setSuggestedHandles(checks.filter((h): h is string => Boolean(h)).slice(0, 3));
        }
      } catch {
        if (!cancelled) setSuggestedHandles([]);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [profile.displayName, profile.handle]);
  const [activeSection, setActiveSection] = useState<'profile' | 'links' | 'theme' | 'share' | 'order' | 'contacts' | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = sessionStorage.getItem('eazzzy_builder_section');
    if (saved && ['profile', 'links', 'theme', 'share', 'order', 'contacts'].includes(saved)) {
      return saved as 'profile' | 'links' | 'theme' | 'share' | 'order' | 'contacts';
    }
    return null;
  });

  useEffect(() => {
    try {
      if (activeSection) {
        sessionStorage.setItem('eazzzy_builder_section', activeSection);
      } else {
        sessionStorage.removeItem('eazzzy_builder_section');
      }
    } catch {
      // ignore storage errors
    }
  }, [activeSection]);
  const [selectedCardId, setSelectedCardId] = useState(() => {
    if (typeof window !== 'undefined') {
      const preselected = sessionStorage.getItem('eazzzy_selected_card_id');
      if (preselected && NFC_PRODUCTS.some((p) => p.id === preselected)) {
        sessionStorage.removeItem('eazzzy_selected_card_id');
        return preselected;
      }
    }
    return NFC_PRODUCTS[0].id;
  });
  const [cardPrintStyle, setCardPrintStyle] = useState<CardPrintStyle>('name-and-logo');
  const [cardPrintName, setCardPrintName] = useState(profile.displayName || user?.displayName || '');
  const [cardPrintTitle, setCardPrintTitle] = useState(profile.headline || '');
  const [shippingName, setShippingName] = useState(profile.displayName || user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [myOrders, setMyOrders] = useState<CardOrder[]>([]);
  const [loadingMyOrders, setLoadingMyOrders] = useState(false);
  const [showExtraOrderForm, setShowExtraOrderForm] = useState(false);
  const [visitorContacts, setVisitorContacts] = useState<VisitorContact[]>([]);

  // Real-time subscription to contacts left by visitors via "Share your contact"
  // Includes previousHandles so contacts gathered before a handle rename stay visible
  const previousHandlesKey = (profile.previousHandles || []).join(',');
  useEffect(() => {
    const handles = Array.from(
      new Set(
        [
          (savedHandle || profile.handle || '').trim().toLowerCase(),
          ...(profile.previousHandles || []).map((h) => h.trim().toLowerCase()),
        ].filter(Boolean)
      )
    );
    if (!user || handles.length === 0) {
      setVisitorContacts([]);
      return;
    }

    const bySource = new Map<string, VisitorContact[]>();
    const syncContacts = () => {
      const merged = new Map<string, VisitorContact>();
      bySource.forEach((items) => {
        items.forEach((c) => merged.set(c.id, c));
      });
      const sorted = Array.from(merged.values()).sort((a, b) => Number(b.id) - Number(a.id));
      setVisitorContacts(sorted);
    };

    const unsubs = handles.map((h) =>
      onSnapshot(
        collection(db, 'profiles', h, 'contacts'),
        (snap) => {
          bySource.set(
            h,
            snap.docs.map((d) => d.data() as VisitorContact)
          );
          syncContacts();
        },
        () => {
          // ignore if rules restrict contacts subcollection
        }
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user, savedHandle, profile.handle, previousHandlesKey]);

  const downloadVisitorVCard = (c: VisitorContact) => {
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${c.name}`,
      `TEL;TYPE=CELL:${c.phone}`,
      c.email ? `EMAIL:${c.email}` : '',
      c.note ? `NOTE:${c.note.replace(/\n/g, ' ')}` : '',
      'END:VCARD',
    ].filter(Boolean);
    const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'contact'}.vcf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Real-time subscription to the signed-in customer's own NFC card orders (strictly scoped by ownerId)
  useEffect(() => {
    const uid = user?.id;
    if (!uid) {
      setMyOrders([]);
      return;
    }

    setLoadingMyOrders(true);
    const qOwner = query(collection(db, 'orders'), where('ownerId', '==', uid));
    const unsub = onSnapshot(
      qOwner,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as CardOrder)
          .sort((a, b) => Number(b.id) - Number(a.id));
        setMyOrders(list);
        setLoadingMyOrders(false);
      },
      () => setLoadingMyOrders(false)
    );

    return () => {
      unsub();
    };
  }, [user?.id]);

  const hasPendingOrder = myOrders.some((o) => o.status === 'pending');
  const HANDLE_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
  const handleCooldownRemainingMs = profile.lastHandleChangeAt
    ? HANDLE_COOLDOWN_MS - (Date.now() - profile.lastHandleChangeAt)
    : 0;
  const isHandleLocked = handleCooldownRemainingMs > 0;
  const daysUntilHandleChange = isHandleLocked
    ? Math.max(1, Math.ceil(handleCooldownRemainingMs / (24 * 60 * 60 * 1000)))
    : 0;
  const nextHandleChangeDate =
    isHandleLocked && profile.lastHandleChangeAt
      ? new Date(profile.lastHandleChangeAt + HANDLE_COOLDOWN_MS).toLocaleDateString()
      : '';
  const isRenamingHandle = Boolean(
    savedHandle &&
    profile.handle.trim().toLowerCase() &&
    profile.handle.trim().toLowerCase() !== savedHandle.trim().toLowerCase()
  );
  const availableProducts = products.filter((p) => !disabledProductIds.includes(p.id));
  const acceptingOrders = appSettings?.acceptingOrders !== false && availableProducts.length > 0;
  const pausedMessage =
    appSettings?.pausedOrdersMessage ||
    'We are temporarily restocking NFC cards. Please check back soon!';
  const supportWhatsAppDigits = (appSettings?.supportWhatsapp || '').replace(/[^\d]/g, '');
  const supportWhatsAppHref =
    supportWhatsAppDigits.length >= 7
      ? `https://wa.me/${supportWhatsAppDigits}?text=${encodeURIComponent(
        `Hi eazzzyconnect, I need help with my NFC card order (@${profile.handle || 'account'}).`
      )}`
      : null;

  useEffect(() => {
    if (disabledProductIds.includes(selectedCardId) && availableProducts.length > 0) {
      setSelectedCardId(availableProducts[0].id);
    }
  }, [disabledProductIds, selectedCardId, availableProducts]);

  useEffect(() => {
    if (!shippingName && (profile.displayName || user?.displayName)) {
      setShippingName(profile.displayName || user?.displayName || '');
    }
  }, [profile.displayName, user?.displayName, shippingName]);

  const configuredOrigin = (
    appSettings?.nfcBaseUrl ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://eazzzyconnect.com')
  ).replace(/\/+$/, '');
  const nfcUrl = `${configuredOrigin}/?u=${profile.handle || 'username'}`;

  useEffect(() => {
    QRCode.toDataURL(nfcUrl, { width: 220, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => { });
  }, [nfcUrl]);

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(nfcUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const duplicateLinkIds = getDuplicateLinkIds(profile.links);

  useEffect(() => {
    if (duplicateLinkIds.size === 0 && saveError.includes('same platform')) {
      setSaveError('');
    }
  }, [duplicateLinkIds.size, saveError]);

  const handleSave = async () => {
    if (duplicateLinkIds.size > 0) {
      setSaveError(
        'Two or more links on the same platform share the exact same label. Rename at least one so visitors can tell them apart.'
      );
      return;
    }
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaveError('');
    setSaving(true);
    try {
      await onSave();
      setSaved(true);
      setActiveSection(null);
      setTimeout(() => setSaved(false), 2000);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError('');
    setOrderSubmitting(true);
    const product = products.find((p) => p.id === selectedCardId) ?? products[0];
    const currency = (pricingConfig?.currency || 'GH₵').trim() || 'GH₵';
    const rawUnitPrice =
      pricingConfig?.prices?.[product.id] ?? product.price.replace(/[^0-9.]/g, '');
    const unitPrice = Number.parseFloat(rawUnitPrice.replace(/,/g, '')) || 0;
    const deliveryFee =
      Number.parseFloat((pricingConfig?.deliveryFee || '0').replace(/,/g, '')) || 0;
    const qty = Math.max(1, Math.min(20, Math.round(orderQuantity)));
    const totalAmount = unitPrice * qty + deliveryFee;

    try {
      await onRequestCard({
        handle: profile.handle || 'username',
        displayName: profile.displayName,
        profileUrl: nfcUrl,
        cardId: product.id,
        cardName: `${product.name} (${product.price})`,
        quantity: qty,
        unitPrice,
        deliveryFee,
        totalAmount,
        currency,
        paymentStatus: 'unpaid',
        ...(selectedCardId === 'custom-logo'
          ? {
              cardPrintStyle,
              ...(cardPrintStyle !== 'logo-only' && cardPrintName.trim()
                ? { cardPrintName: cardPrintName.trim() }
                : {}),
              ...(cardPrintStyle !== 'logo-only' && cardPrintTitle.trim()
                ? { cardPrintTitle: cardPrintTitle.trim() }
                : {}),
              ...(cardPrintStyle !== 'name-only' && cardLogoUrl ? { logoUrl: cardLogoUrl } : {}),
            }
          : {
              ...(cardPrintName.trim() ? { cardPrintName: cardPrintName.trim() } : {}),
              ...(cardPrintTitle.trim() ? { cardPrintTitle: cardPrintTitle.trim() } : {}),
            }),
        shippingName: shippingName.trim(),
        phone: phone.trim(),
        shippingAddress: shippingAddress.trim(),
      });
      setOrderSubmitted(true);
      setShowExtraOrderForm(false);
      setOrderQuantity(1);
      setPhone('');
      setShippingAddress('');
      setCardLogoUrl('');
      setTimeout(() => setOrderSubmitted(false), 5000);
    } catch (err: unknown) {
      setOrderError(
        err instanceof Error
          ? err.message
          : 'Could not submit your order right now. Please try again.'
      );
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleCancelPendingOrder = async (orderId: string) => {
    setCancellingOrderId(orderId);
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: 'cancelled' });
      setConfirmCancelOrderId(null);
    } catch {
      setOrderError('Could not cancel this order. It may already be in progress.');
    } finally {
      setCancellingOrderId(null);
    }
  };

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    onChange({ ...profile, [key]: value });
  };

  const handlePhotoUpload = async (file: File | undefined, target: CropTarget) => {
    if (!file) return;
    setPhotoError('');
    setUploadingTarget(target);
    try {
      const decoded = await readImageFileForCrop(file);
      setPendingCrop({ ...decoded, target });
    } catch (err: unknown) {
      setPhotoError(err instanceof Error ? err.message : 'Could not load that image.');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleConfirmCrop = (dataUrl: string) => {
    if (!pendingCrop) return;
    if (pendingCrop.target === 'avatar') {
      updateField('avatarUrl', dataUrl);
    } else {
      onChange({ ...profile, coverUrl: dataUrl, showCover: true });
    }
    setPendingCrop(null);
  };

  const addLink = () => {
    const newLink: SocialLink = {
      id: Date.now().toString(),
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://instagram.com/',
      clicks: 0,
    };
    onChange({ ...profile, links: [...profile.links, newLink] });
  };

  const updateLink = (id: string, patch: Partial<SocialLink>) => {
    onChange({
      ...profile,
      links: profile.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });
  };

  const removeLink = (id: string) => {
    onChange({
      ...profile,
      links: profile.links.filter((l) => l.id !== id),
    });
  };

  const moveLink = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= profile.links.length) return;
    const next = [...profile.links];
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ ...profile, links: next });
  };

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-white">
      {/* Soft pastel radial glows */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-sky-200/35 blur-[110px]" />
        <div className="absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-amber-100/45 blur-[110px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 border-b border-slate-200/70 pb-5 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
          <div className="min-w-0">
            <div className="mb-2">
              <BrandLogo variant="black" size="sm" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
              Profile Builder
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#5c6778] break-words">
              {user ? (
                <>
                  Signed in as <span className="font-semibold text-[#0f172a]">{user.displayName}</span>{' '}
                  <span className="hidden sm:inline">({user.email})</span>
                </>
              ) : (
                'Customize your page freely. Sign in when you are ready to save.'
              )}
            </p>
          </div>
          {saved && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-xs">
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Changes saved
            </span>
          )}
        </div>

        {/* Unsaved Changes Banner */}
        {hasUnsavedChanges && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-950">
              <Info className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                You have unsaved changes — click <span className="font-semibold">Save Changes</span> to update your live NFC page.
              </span>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        )}

        {/* Mobile Edit / Preview Switcher */}
        <div className="mb-6 grid grid-cols-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab('edit')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${mobileTab === 'edit'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${mobileTab === 'preview'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Live Preview
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-8">
          {/* Left Sidebar (Menu List or Full-Width Active Section) */}
          <div
            className={`space-y-4 lg:order-1 ${mobileTab === 'preview' ? 'hidden lg:block' : 'block'
              } ${activeSection === null
                ? 'lg:col-span-4'
                : 'lg:col-span-12 mx-auto w-full max-w-4xl'
              }`}
          >
            {activeSection === null ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-2.5">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-700">
                    Edit
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {[
                    {
                      id: 'profile',
                      icon: User,
                      title: 'Bio & Details',
                      desc: 'Help others learn more about you.',
                    },
                    {
                      id: 'links',
                      icon: Share2,
                      title: `Social Links (${profile.links.length})`,
                      desc: 'Connect your social media profiles.',
                    },
                    {
                      id: 'theme',
                      icon: Layout,
                      title: 'Appearance',
                      desc: 'Switch light/dark theme or layout.',
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setActiveSection(item.id as 'profile' | 'links' | 'theme' | 'share' | 'order')
                        }
                        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <Icon className="h-5 w-5 shrink-0 text-[#4b93f7]" />
                          <div className="min-w-0">
                            <p className="text-base font-bold text-[#0f172a]">{item.title}</p>
                            <p className="truncate text-sm font-medium text-slate-600">{item.desc}</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                      </button>
                    );
                  })}
                </div>

                <div className="border-y border-slate-100 bg-slate-50/50 px-5 py-2.5">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-700">
                    Manage
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {[
                    {
                      id: 'share',
                      icon: QrCode,
                      title: 'NFC & QR',
                      desc: 'Copy your card link or download QR.',
                    },
                    {
                      id: 'order',
                      icon: CreditCard,
                      title: myOrders.length > 0 ? `My NFC Cards (${myOrders.length})` : 'Order NFC Card',
                      desc:
                        myOrders.length > 0
                          ? 'Track delivery or order another card.'
                          : 'Request a physical NFC card.',
                    },
                    {
                      id: 'contacts',
                      icon: Users,
                      title:
                        visitorContacts.length > 0
                          ? `Shared Contacts (${visitorContacts.length})`
                          : 'Shared Contacts',
                      desc: 'People who shared their contact with you.',
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setActiveSection(
                            item.id as 'profile' | 'links' | 'theme' | 'share' | 'order' | 'contacts'
                          )
                        }
                        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <Icon className="h-5 w-5 shrink-0 text-[#4b93f7]" />
                          <div className="min-w-0">
                            <p className="text-base font-bold text-[#0f172a]">{item.title}</p>
                            <p className="truncate text-sm font-medium text-slate-600">{item.desc}</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                      </button>
                    );
                  })}
                  {onOpenSupport && (
                    <button
                      type="button"
                      onClick={onOpenSupport}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <LifeBuoy className="h-5 w-5 shrink-0 text-[#4b93f7]" />
                        <div className="min-w-0">
                          <p className="text-base font-bold text-[#0f172a]">Help &amp; Support</p>
                          <p className="truncate text-sm font-medium text-slate-600">
                            Contact our team about cards or your page.
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1a2332] shadow-sm border border-slate-200/80 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to menu
              </button>
            )}

            {/* Your NFC Card Link & QR Backup */}
            {activeSection === 'share' && (
              <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#000000]">
                    <Link2 className="h-3.5 w-3.5 text-[#60A5FA]" />
                    Your NFC Card Link (paste into NFC Tools)
                  </div>
                  {user && (
                    <span className="rounded-full bg-[#FAFAFA] border border-[#E5E5E5] px-2.5 py-0.5 font-mono-tech text-[11px] text-[#000000]">
                      {liveTaps} taps
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={nfcUrl}
                    className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 font-mono-tech text-xs text-[#000000] outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#000000] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] transition hover:bg-[#262626] cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                {qrDataUrl && (
                  <div className="flex items-center justify-between gap-4 border-t border-[#E5E5E5] pt-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={qrDataUrl}
                        alt="QR Code"
                        className="h-14 w-14 rounded-lg border border-[#E5E5E5] bg-white p-1"
                      />
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#000000]">
                          <QrCode className="h-3.5 w-3.5 text-[#60A5FA]" />
                          QR Code Backup
                        </p>
                        <p className="text-[11px] text-[#525252]">
                          Print on the back of your card for older phones.
                        </p>
                      </div>
                    </div>
                    <a
                      href={qrDataUrl}
                      download={`${profile.handle || 'taplink'}-qr.png`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#000000] hover:bg-[#F5F5F5]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>

            )}

            {/* Profile Details */}
            {activeSection === 'profile' && (
              <>
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-7 space-y-5">
                  <h2 className="font-display text-lg font-bold tracking-tight text-[#0f172a]">Profile Details</h2>

                  {photoError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {photoError}
                    </div>
                  )}

                  {/* Profile Photo Upload */}
                  <div className="flex flex-wrap items-center gap-4">
                    {uploadingTarget === 'avatar' ? (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#E5E5E5] bg-slate-100">
                        <Loader2 className="h-5 w-5 animate-spin text-[#2563eb]" />
                      </div>
                    ) : profile.avatarUrl ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.displayName || 'Profile'}
                        className="h-16 w-16 shrink-0 rounded-full object-cover border border-[#E5E5E5]"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-base font-bold text-slate-500">
                        {getInitials(profile.displayName) || <User className="h-5 w-5" />}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-2 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#000000] transition hover:bg-[#F5F5F5] cursor-pointer">
                          <Upload className="h-3.5 w-3.5" />
                          {profile.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              handlePhotoUpload(file, 'avatar');
                            }}
                          />
                        </label>
                        {profile.avatarUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setPhotoError('');
                              updateField('avatarUrl', '');
                            }}
                            className="rounded-xl px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#525252]">JPG, PNG or WebP · max 10 MB</p>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                      Cover photo <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex h-16 w-28 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        {uploadingTarget === 'cover' ? (
                          <Loader2 className="h-5 w-5 animate-spin text-[#2563eb]" />
                        ) : profile.coverUrl ? (
                          <img
                            src={profile.coverUrl}
                            alt="Cover"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400">No cover</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-2 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#000000] transition hover:bg-[#F5F5F5] cursor-pointer">
                          <Upload className="h-3.5 w-3.5" />
                          {profile.coverUrl ? 'Change cover' : 'Upload cover'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              handlePhotoUpload(file, 'cover');
                            }}
                          />
                        </label>
                        {profile.coverUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setPhotoError('');
                              updateField('coverUrl', '');
                            }}
                            className="rounded-xl px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-[#525252]">
                      Displayed as a wide banner at the top of your page (cropped to 2:1 landscape).
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={profile.displayName}
                        onChange={(e) => updateField('displayName', e.target.value)}
                        className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label className="block text-xs font-medium text-[#525252]">
                          Handle (eazzzyconnect.com/...)
                        </label>
                        {isHandleLocked && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            <Lock className="h-2.5 w-2.5" />
                            Locked ({daysUntilHandleChange}d)
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={profile.handle}
                        disabled={isHandleLocked}
                        onChange={(e) => {
                          setSaveError('');
                          updateField('handle', e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''));
                        }}
                        className={`w-full min-w-0 rounded-xl border px-3.5 py-2.5 text-sm outline-none ${isHandleLocked
                          ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed'
                          : 'border-[#D4D4D4] bg-[#FAFAFA] text-[#000000] focus:border-[#000000]'
                          }`}
                      />
                      {isHandleLocked ? (
                        <p className="mt-1.5 text-[11px] text-slate-500">
                          Handles can be changed once every 30 days. Next change available on{' '}
                          <span className="font-semibold text-slate-700">{nextHandleChangeDate}</span>.
                        </p>
                      ) : (
                        <>
                          {suggestedHandles.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] text-[#525252]">Available:</span>
                              {suggestedHandles.map((h) => (
                                <button
                                  key={h}
                                  type="button"
                                  onClick={() => {
                                    setSaveError('');
                                    updateField('handle', h);
                                  }}
                                  className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono-tech text-[11px] font-medium text-blue-600 transition hover:bg-blue-100 cursor-pointer"
                                >
                                  {h}
                                </button>
                              ))}
                            </div>
                          )}
                          {isRenamingHandle && (
                            <div className="mt-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                              <span>
                                Changing your handle locks it for <span className="font-semibold">30 days</span>. Your old link (
                                <span className="font-mono-tech">@{savedHandle}</span>) will automatically redirect so existing NFC cards and QR codes keep working.
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profile.email || ''}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="kwame@example.com"
                      className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#525252]">Location</label>
                    <input
                      type="text"
                      value={profile.location || ''}
                      onChange={(e) => updateField('location', e.target.value)}
                      placeholder="Accra, Ghana"
                      className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                      One-Line Headline
                    </label>
                    <input
                      type="text"
                      value={profile.headline || ''}
                      onChange={(e) => updateField('headline', e.target.value)}
                      placeholder="Product Designer · Accra"
                      className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                        Spotlight CTA Label
                      </label>
                      <input
                        type="text"
                        value={profile.spotlightLabel || ''}
                        onChange={(e) => updateField('spotlightLabel', e.target.value)}
                        placeholder="Book a Call / WhatsApp Me"
                        className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                        Spotlight CTA URL
                      </label>
                      <input
                        type="url"
                        value={profile.spotlightUrl || ''}
                        onChange={(e) => updateField('spotlightUrl', e.target.value)}
                        placeholder="https://wa.me/233240000000"
                        className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center justify-between rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3.5 py-2.5 cursor-pointer">
                    <div>
                      <p className="text-xs font-medium text-[#000000]">
                        Allow visitors to leave their contact
                      </p>
                      <p className="text-[11px] text-[#525252]">
                        Shows a quick &ldquo;Leave Your Contact&rdquo; button on your public page.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(profile.allowContactBack)}
                      onChange={(e) => updateField('allowContactBack', e.target.checked)}
                      className="h-4 w-4 accent-[#000000]"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/50 px-3.5 py-2.5 cursor-pointer">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-medium text-amber-950">
                        <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                        Pause my public page (Lost Card Protection)
                      </p>
                      <p className="text-[11px] text-amber-900/80">
                        Temporarily hides your phone, links, and bio if you misplace your NFC card.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(profile.isPaused)}
                      onChange={(e) => updateField('isPaused', e.target.checked)}
                      className="h-4 w-4 accent-amber-600"
                    />
                  </label>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="block text-xs font-medium text-[#525252]">
                        Phone Numbers (for Save Contact)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const current =
                            profile.phones && profile.phones.length > 0
                              ? profile.phones
                              : [profile.phone || ''];
                          const next = [...current, ''];
                          onChange({ ...profile, phones: next, phone: next[0] || '' });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#000000] hover:text-[#60A5FA] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Add Phone
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(profile.phones && profile.phones.length > 0
                        ? profile.phones
                        : [profile.phone || '']
                      ).map((num, idx, arr) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="tel"
                            value={num}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = e.target.value;
                              onChange({ ...profile, phones: next, phone: next[0] || '' });
                            }}
                            placeholder="+233 55 000 0000"
                            className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                          />
                          {arr.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = arr.filter((_, i) => i !== idx);
                                onChange({ ...profile, phones: next, phone: next[0] || '' });
                              }}
                              className="rounded-lg p-2 text-[#525252] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                              aria-label="Remove phone"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#525252]">Bio</label>
                    <textarea
                      rows={5}
                      value={profile.bio}
                      onChange={(e) => updateField('bio', e.target.value)}
                      className="w-full min-w-0 min-h-[120px] resize-y rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                    />
                  </div>
                </div>

                {saveError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {saveError}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>

              </>
            )}

            {/* Theme & Layout Picker */}
            {activeSection === 'theme' && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-7">
                <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
                  <div className="space-y-6">
                    <div>
                      <h2 className="font-display text-lg font-bold tracking-tight text-[#0f172a] mb-1">
                        Page Theme
                      </h2>
                      <p className="text-xs text-slate-500 mb-4">
                        Choose from 8 curated color themes for your public page.
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
                        {THEMES.map((id) => {
                          const t = THEME_STYLES[id];
                          const active = (profile.theme || 'minimal') === id;
                          const isDark = t.isDark;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => updateField('theme', id)}
                              className={`rounded-2xl border p-3 text-left transition cursor-pointer ${active
                                ? 'border-[#0f172a] bg-[#eef3f8]/60 ring-1 ring-[#0f172a]'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                              <div
                                className={`mb-2 flex h-10 w-full items-center justify-between rounded-xl border px-2.5 ${t.bg} ${isDark ? 'border-white/10 text-white' : 'border-slate-200 text-[#0f172a]'
                                  }`}
                              >
                                {isDark ? (
                                  <Moon className="h-3.5 w-3.5 opacity-80" />
                                ) : (
                                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                                )}
                                <div className="flex flex-col items-end gap-1">
                                  <span
                                    className={`h-1.5 w-9 rounded-full ${isDark ? 'bg-white/70' : 'bg-slate-800/70'
                                      }`}
                                  />
                                  <span
                                    className={`h-1.5 w-5 rounded-full ${isDark ? 'bg-white/30' : 'bg-slate-400/50'
                                      }`}
                                  />
                                </div>
                              </div>
                              <span className="block truncate text-xs font-semibold text-[#0f172a]">
                                {t.name}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                                {t.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h2 className="font-display text-lg font-bold tracking-tight text-[#0f172a] mb-1">
                        Photo &amp; Text Layout
                      </h2>
                      <p className="text-xs text-slate-500 mb-4">
                        Choose how your photo and name appear at the top of your page.
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                        {[
                          {
                            id: 'small-circle',
                            name: 'Small Circle',
                            desc: 'Compact circular avatar beside your name.',
                          },
                          {
                            id: 'split',
                            name: 'Compact Split',
                            desc: 'Small rounded-square photo beside your name.',
                          },
                          {
                            id: 'large-circle',
                            name: 'Large Circle',
                            desc: 'Centered large circular avatar above your name.',
                          },
                          {
                            id: 'banner',
                            name: 'Full Banner',
                            desc: 'Wide cover photo at the top above your bio.',
                          },
                        ].map((opt) => {
                          const active = (profile.photoLayout || 'small-circle') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateField(
                                  'photoLayout',
                                  opt.id as 'split' | 'large-circle' | 'small-circle' | 'banner'
                                )
                              }
                              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${active
                                ? 'border-[#0f172a] bg-[#eef3f8]/60 ring-1 ring-[#0f172a]'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                              <span className="block text-sm font-semibold text-[#0f172a]">
                                {opt.name}
                              </span>
                              <span className="mt-1 block text-xs text-slate-500">{opt.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                      {(profile.photoLayout || 'small-circle') === 'banner' && !profile.coverUrl && (
                        <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-xs text-sky-900">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
                          <span>
                            Tip: Upload a landscape cover photo in <span className="font-semibold">Bio &amp; Details</span> for the sharpest Full Banner look.
                          </span>
                        </div>
                      )}

                      {(profile.coverUrl || (profile.photoLayout || 'small-circle') === 'banner') && (
                        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {profile.coverUrl && (
                              <img
                                src={profile.coverUrl}
                                alt="Cover thumbnail"
                                className="h-9 w-14 shrink-0 rounded-lg object-cover border border-slate-200"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#0f172a]">Show cover banner</p>
                              <p className="text-[11px] text-slate-500">
                                {profile.showCover === false
                                  ? 'Banner hidden on your page'
                                  : 'Displayed at the top of your page'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            {profile.coverUrl && (
                              <button
                                type="button"
                                onClick={() => onChange({ ...profile, coverUrl: '', showCover: true })}
                                className="text-[11px] font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                            <button
                              type="button"
                              role="switch"
                              aria-checked={profile.showCover !== false}
                              aria-label="Show cover banner"
                              onClick={() => updateField('showCover', profile.showCover === false)}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${profile.showCover !== false ? 'bg-[#0f172a]' : 'bg-slate-300'
                                }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${profile.showCover !== false ? 'translate-x-6' : 'translate-x-1'
                                  }`}
                              />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                    <AboutPage profile={profile} frame previewOnly />
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}

            {/* Social Links */}
            {activeSection === 'links' && (
              <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#000000]">Social Links</h2>
                  <button
                    type="button"
                    onClick={addLink}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#000000] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#262626] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Link
                  </button>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-sky-900">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <p>
                    You can add <span className="font-semibold">multiple links of the same platform</span>{' '}
                    (like two YouTube channels) and edit each display label so visitors can tell them apart.
                  </p>
                </div>

                {saveError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {saveError}
                  </div>
                )}

                <div className="space-y-3">
                  {profile.links.map((link, idx) => {
                    const isDuplicate = duplicateLinkIds.has(link.id);
                    return (
                      <div
                        key={link.id}
                        className={`rounded-xl border p-3.5 space-y-2.5 ${isDuplicate
                          ? 'border-amber-300 bg-amber-50/50'
                          : 'border-[#E5E5E5] bg-[#FAFAFA]'
                          }`}
                      >
                        {/* Top row: Icon + Platform + Reorder + Delete */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E5] bg-white">
                              <SocialIcon
                                platform={link.platform}
                                className={`h-4 w-4 ${PLATFORM_META[link.platform].color}`}
                              />
                            </div>

                            <select
                              value={link.platform}
                              onChange={(e) => {
                                const platform = e.target.value as SocialPlatform;
                                updateLink(link.id, {
                                  platform,
                                  label: PLATFORM_META[platform].label,
                                });
                              }}
                              className="rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#000000] outline-none"
                            >
                              {PLATFORMS.map((p) => (
                                <option key={p} value={p}>
                                  {PLATFORM_META[p].label}
                                </option>
                              ))}
                            </select>

                            <span className="hidden sm:inline font-mono-tech text-[10px] text-[#525252]">
                              {(profile.linkClicks?.[link.id.replace(/[.$/[\]#]/g, '_')] ?? 0) + (link.clicks ?? 0)} clicks
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveLink(idx, -1)}
                              disabled={idx === 0}
                              className="rounded-lg p-1.5 text-[#525252] hover:bg-white disabled:opacity-30 cursor-pointer"
                              aria-label="Move link up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveLink(idx, 1)}
                              disabled={idx === profile.links.length - 1}
                              className="rounded-lg p-1.5 text-[#525252] hover:bg-white disabled:opacity-30 cursor-pointer"
                              aria-label="Move link down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLink(link.id)}
                              className="rounded-lg p-1.5 text-[#525252] hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                              aria-label="Remove link"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Label + URL */}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            value={link.label}
                            onChange={(e) => {
                              setSaveError('');
                              updateLink(link.id, { label: e.target.value });
                            }}
                            placeholder="Button label"
                            className={`w-full min-w-0 rounded-xl border bg-white px-3.5 py-2.5 text-sm font-medium text-[#0f172a] outline-none ${isDuplicate
                              ? 'border-amber-400 focus:border-amber-500'
                              : 'border-slate-200 focus:border-[#0f172a]'
                              }`}
                          />
                          <input
                            type="url"
                            value={link.url}
                            onChange={(e) => updateLink(link.id, { url: e.target.value })}
                            placeholder={PLATFORM_META[link.platform].placeholder}
                            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-[#0f172a]"
                          />
                        </div>
                        {isDuplicate && (
                          <p className="text-[11px] font-medium text-amber-800">
                            Duplicate {PLATFORM_META[link.platform].label} label — rename this so visitors can tell them apart.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}

            {/* Customer NFC Card Tracker & Order Form */}
            {activeSection === 'order' && (
              <div className="space-y-5">
                {orderSubmitted && (
                  <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    Order received! We&apos;ll reach out to confirm delivery — you pay on delivery.
                  </div>
                )}

                {/* Existing Orders List */}
                {(loadingMyOrders || myOrders.length > 0) && (
                  <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0f172a] text-white">
                          <Package className="h-4 w-4" />
                        </div>
                        <div>
                          <h2 className="font-display text-lg font-bold tracking-tight text-[#0f172a]">
                            My NFC Cards
                          </h2>
                          <p className="text-xs text-slate-500">
                            {myOrders.length === 1
                              ? '1 card order · Pay on delivery'
                              : `${myOrders.length} card orders · Pay on delivery`}
                          </p>
                        </div>
                      </div>

                      {!showExtraOrderForm && (
                        <button
                          type="button"
                          onClick={() => setShowExtraOrderForm(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1e293b] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Order New Card
                        </button>
                      )}
                    </div>

                    {loadingMyOrders && myOrders.length === 0 ? (
                      <div className="flex items-center justify-center py-8 text-xs text-slate-500">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2563eb]" />
                        Loading your orders…
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50/40">
                        {myOrders.map((ord) => {
                          const steps = ['Received', 'Card Ready', 'Out for Delivery', 'Delivered'];
                          const isCancelled = ord.status === 'cancelled';
                          const currentIdx =
                            ord.status === 'delivered'
                              ? 3
                              : ord.status === 'shipped'
                                ? 2
                                : ord.status === 'programmed'
                                  ? 1
                                  : 0;
                          const statusLabel =
                            ord.status === 'cancelled'
                              ? 'Cancelled'
                              : ord.status === 'delivered'
                                ? 'Delivered'
                                : ord.status === 'shipped'
                                  ? 'Out for Delivery'
                                  : ord.status === 'programmed'
                                    ? 'Card Ready'
                                    : 'Order Received';
                          const statusBadge =
                            ord.status === 'cancelled'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : ord.status === 'delivered'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : ord.status === 'shipped'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : ord.status === 'programmed'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200';
                          const cardSwatch =
                            ord.cardId === 'plain-black'
                              ? 'bg-zinc-900 text-white border-zinc-800'
                              : ord.cardId === 'custom-logo'
                                ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-blue-500'
                                : 'bg-white text-slate-700 border-slate-200';
                          const qty = ord.quantity && ord.quantity > 1 ? ord.quantity : 1;
                          const currency = ord.currency || pricingConfig?.currency || 'GH₵';

                          return (
                            <div key={ord.id} className="p-4 sm:p-5 space-y-4">
                              {/* Row 1: Card + Status */}
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`flex h-10 w-13 shrink-0 items-center justify-center rounded-xl border shadow-2xs ${cardSwatch}`}
                                  >
                                    {ord.logoUrl ? (
                                      <img
                                        src={ord.logoUrl}
                                        alt="Custom logo"
                                        className="h-6 w-6 rounded object-contain bg-white/95 p-0.5"
                                      />
                                    ) : (
                                      <CreditCard className="h-4 w-4 opacity-80" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-[#0f172a]">
                                      {ord.cardName}
                                      {qty > 1 ? ` × ${qty}` : ''}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      Order #{ord.id.slice(-6)} · {ord.createdAt}
                                      {typeof ord.totalAmount === 'number' && ord.totalAmount > 0
                                        ? ` · Total: ${currency} ${ord.totalAmount.toLocaleString()}`
                                        : ''}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  {ord.paymentStatus && ord.paymentStatus !== 'unpaid' && (
                                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                                      Paid · {ord.paymentStatus}
                                    </span>
                                  )}
                                  <span
                                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${statusBadge}`}
                                  >
                                    {statusLabel}
                                  </span>
                                </div>
                              </div>

                              {/* Row 2: Clean connected progress track (hidden when cancelled) */}
                              {!isCancelled && (
                                <div className="pt-1">
                                  <div className="relative flex items-center justify-between">
                                    <div className="absolute left-0 right-0 top-2.5 h-0.5 bg-slate-200" />
                                    <div
                                      className="absolute left-0 top-2.5 h-0.5 bg-[#0f172a] transition-all duration-300"
                                      style={{ width: `${(currentIdx / (steps.length - 1)) * 100}%` }}
                                    />
                                    {steps.map((label, idx) => {
                                      const reached = idx <= currentIdx;
                                      const isCurrent = idx === currentIdx;
                                      return (
                                        <div
                                          key={label}
                                          className={`relative z-10 flex flex-col ${idx === 0
                                            ? 'items-start'
                                            : idx === steps.length - 1
                                              ? 'items-end'
                                              : 'items-center'
                                            }`}
                                        >
                                          <span
                                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${reached
                                              ? 'border-[#0f172a] bg-[#0f172a] text-white'
                                              : 'border-slate-300 bg-white text-transparent'
                                              }`}
                                          >
                                            {idx < currentIdx || ord.status === 'delivered' ? (
                                              <Check className="h-3 w-3" />
                                            ) : (
                                              <span
                                                className={`h-1.5 w-1.5 rounded-full ${isCurrent ? 'bg-white' : 'bg-transparent'
                                                  }`}
                                              />
                                            )}
                                          </span>
                                          <span
                                            className={`mt-1.5 text-[10px] sm:text-[11px] font-medium ${reached ? 'text-[#0f172a]' : 'text-slate-400'
                                              }`}
                                          >
                                            {label}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Row 3: Compact delivery metadata + cancel option while pending */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                  <span className="inline-flex items-center gap-1.5">
                                    <User className="h-3.5 w-3.5 text-slate-400" />
                                    {ord.shippingName}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5">
                                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                                    {ord.phone}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                    {ord.shippingAddress}
                                  </span>
                                </div>

                                {ord.status === 'pending' && (
                                  confirmCancelOrderId === ord.id ? (
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={cancellingOrderId === ord.id}
                                        onClick={() => void handleCancelPendingOrder(ord.id)}
                                        className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                                      >
                                        {cancellingOrderId === ord.id ? 'Cancelling…' : 'Confirm cancel'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmCancelOrderId(null)}
                                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                                      >
                                        Keep
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmCancelOrderId(ord.id)}
                                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                    >
                                      <X className="h-3 w-3" />
                                      Cancel order
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {(supportWhatsAppHref || appSettings?.supportEmail) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs">
                            <span className="text-slate-600">Need help with your card order?</span>
                            <div className="flex flex-wrap items-center gap-2">
                              {supportWhatsAppHref && (
                                <a
                                  href={supportWhatsAppHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  WhatsApp Support
                                </a>
                              )}
                              {appSettings?.supportEmail && (
                                <a
                                  href={`mailto:${appSettings.supportEmail}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  <Mail className="h-3.5 w-3.5" />
                                  Email Support
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Order Form: shown directly when no orders exist, or toggled via "+ Order New Card" */}
                {(myOrders.length === 0 || showExtraOrderForm) &&
                  (!acceptingOrders ? (
                    <div className="rounded-3xl border border-amber-200 bg-amber-50/80 p-5 sm:p-6 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-base font-bold text-amber-950">
                          NFC Card Orders Temporarily Paused
                        </h2>
                        {myOrders.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowExtraOrderForm(false)}
                            className="rounded-lg px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
                          >
                            Close
                          </button>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-amber-900">{pausedMessage}</p>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleOrderSubmit}
                      className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#60A5FA]/10 text-[#2563eb]">
                            <CreditCard className="h-4 w-4" />
                          </div>
                          <div>
                            <h2 className="font-display text-base font-bold text-[#0f172a]">
                              {myOrders.length > 0
                                ? 'Order Another NFC Card or Tag'
                                : 'Order NFC Card or Tag (Pay on Delivery)'}
                            </h2>
                            <p className="text-xs text-slate-500">
                              {hasPendingOrder
                                ? 'You already have a pending order above — submit only if you need an extra card.'
                                : deliveryNote ||
                                'No payment needed now — our team will confirm and you pay on delivery.'}
                            </p>
                          </div>
                        </div>
                        {myOrders.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowExtraOrderForm(false)}
                            className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      {orderError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                          {orderError}
                        </div>
                      )}

                      {/* Live Front & Back Interactive Card Preview */}
                      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-50 to-white p-4 sm:p-6">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Live Card Preview
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Click card to flip Front / Back
                          </span>
                        </div>
                        <NfcCardPreview
                          cardId={selectedCardId}
                          printStyle={selectedCardId === 'custom-logo' ? cardPrintStyle : 'name-only'}
                          printName={cardPrintName || profile.displayName || shippingName}
                          printTitle={cardPrintTitle}
                          handle={profile.handle || 'yourname'}
                          logoUrl={cardLogoUrl}
                          qrDataUrl={qrDataUrl}
                          allowFlip
                        />
                      </div>

                      {/* Card Finish Picker */}
                      <div>
                        <p className="mb-2 text-xs font-semibold text-[#0f172a]">
                          1. Choose your card finish
                        </p>
                        <div className="grid gap-3 sm:grid-cols-3">
                          {products.map((p) => {
                            const outOfStock = disabledProductIds.includes(p.id);
                            const active = !outOfStock && selectedCardId === p.id;
                            const swatch =
                              p.id === 'plain-black'
                                ? 'bg-gradient-to-br from-zinc-700 to-black border-zinc-800'
                                : p.id === 'custom-logo'
                                  ? 'bg-gradient-to-br from-[#0f172a] via-indigo-900 to-blue-700 border-blue-600/40'
                                  : 'bg-gradient-to-br from-white to-slate-100 border-slate-200';
                            return (
                              <button
                                key={p.id}
                                type="button"
                                disabled={outOfStock}
                                onClick={() => setSelectedCardId(p.id)}
                                className={`rounded-2xl border p-3.5 text-left transition ${outOfStock
                                  ? 'border-slate-200 bg-slate-100/70 opacity-60 cursor-not-allowed'
                                  : active
                                    ? 'border-[#0f172a] bg-[#eef3f8]/60 ring-1 ring-[#0f172a] cursor-pointer'
                                    : 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
                                  }`}
                              >
                                <div className="mb-2.5 flex items-center justify-between gap-2">
                                  <span className={`h-6 w-10 rounded-md border shadow-2xs ${swatch}`} />
                                  {outOfStock ? (
                                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                      Out of stock
                                    </span>
                                  ) : p.badge ? (
                                    <span className="rounded-full bg-[#0f172a] px-2 py-0.5 text-[10px] font-semibold text-white">
                                      {p.badge}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-xs font-bold text-[#0f172a]">{p.name}</p>
                                <p className="mt-0.5 text-[11px] text-slate-500">{p.material}</p>
                                <p className="mt-1.5 font-mono-tech text-xs font-bold text-[#0f172a]">
                                  {p.price}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Customization: What goes on the card? */}
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3.5">
                        <div>
                          <p className="text-xs font-semibold text-[#0f172a]">
                            2. Personalize what&apos;s on your card
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {selectedCardId === 'custom-logo'
                              ? 'Choose whether to print your name, your brand logo, or both on the front.'
                              : 'Preview how your name or role looks on your card.'}
                          </p>
                        </div>

                        {selectedCardId === 'custom-logo' && (
                          <div className="grid grid-cols-3 gap-2">
                            {(
                              [
                                ['name-and-logo', 'Name + Logo'],
                                ['logo-only', 'Logo Only'],
                                ['name-only', 'Name Only'],
                              ] as Array<[CardPrintStyle, string]>
                            ).map(([styleId, label]) => {
                              const active = cardPrintStyle === styleId;
                              return (
                                <button
                                  key={styleId}
                                  type="button"
                                  onClick={() => setCardPrintStyle(styleId)}
                                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                                    active
                                      ? 'border-[#0f172a] bg-[#0f172a] text-white'
                                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {(selectedCardId !== 'custom-logo' || cardPrintStyle !== 'logo-only') && (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                                Name on Card
                              </label>
                              <input
                                type="text"
                                value={cardPrintName}
                                onChange={(e) => setCardPrintName(e.target.value)}
                                placeholder={profile.displayName || 'Kwame Mensah'}
                                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#0f172a] outline-none focus:border-[#0f172a]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                                Title / Company <span className="text-slate-400">(optional)</span>
                              </label>
                              <input
                                type="text"
                                value={cardPrintTitle}
                                onChange={(e) => setCardPrintTitle(e.target.value)}
                                placeholder="e.g. Founder · Studio Accra"
                                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#0f172a] outline-none focus:border-[#0f172a]"
                              />
                            </div>
                          </div>
                        )}

                        {selectedCardId === 'custom-logo' && cardPrintStyle !== 'name-only' && (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-3.5">
                            <label className="block text-xs font-semibold text-[#0f172a] mb-2">
                              Upload Brand Logo (PNG, JPG, SVG, or WebP)
                            </label>
                            <div className="flex flex-wrap items-center gap-3">
                              {cardLogoUrl && (
                                <img
                                  src={cardLogoUrl}
                                  alt="Card Logo"
                                  className="h-12 w-12 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1"
                                />
                              )}
                              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-slate-100 cursor-pointer">
                                <Upload className="h-3.5 w-3.5" />
                                {cardLogoUrl ? 'Change Logo' : 'Choose Logo File'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!file) return;
                                    if (file.size > 10 * 1024 * 1024) {
                                      setOrderError('Logo file is too large. Please pick a file under 10 MB.');
                                      return;
                                    }
                                    setOrderError('');
                                    const reader = new FileReader();
                                    reader.onload = () => {
                                      if (typeof reader.result !== 'string') return;
                                      if (file.type === 'image/svg+xml' && reader.result.length < 400_000) {
                                        setCardLogoUrl(reader.result);
                                        return;
                                      }
                                      const img = new Image();
                                      img.onload = () => {
                                        const max = 600;
                                        const scale = Math.min(1, max / Math.max(img.width, img.height));
                                        const canvas = document.createElement('canvas');
                                        canvas.width = Math.max(1, Math.round(img.width * scale));
                                        canvas.height = Math.max(1, Math.round(img.height * scale));
                                        const ctx = canvas.getContext('2d');
                                        if (!ctx) return;
                                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                                        setCardLogoUrl(canvas.toDataURL('image/png'));
                                      };
                                      img.onerror = () =>
                                        setOrderError('Could not read that logo image. Try PNG, JPG, SVG, or WebP.');
                                      img.src = reader.result;
                                    };
                                    reader.readAsDataURL(file);
                                  }}
                                />
                              </label>
                              {cardLogoUrl && (
                                <button
                                  type="button"
                                  onClick={() => setCardLogoUrl('')}
                                  className="text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={shippingName}
                            onChange={(e) => setShippingName(e.target.value)}
                            className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+233 24 000 0000"
                            className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                          Location / Delivery Area
                        </label>
                        <input
                          type="text"
                          required
                          value={shippingAddress}
                          onChange={(e) => setShippingAddress(e.target.value)}
                          placeholder="East Legon, Accra (or GhanaPost GPS)"
                          className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                        />
                      </div>

                      {(() => {
                        const selectedProd =
                          products.find((p) => p.id === selectedCardId) ?? products[0];
                        const currency = (pricingConfig?.currency || 'GH₵').trim() || 'GH₵';
                        const rawUnit =
                          pricingConfig?.prices?.[selectedProd.id] ??
                          selectedProd.price.replace(/[^0-9.]/g, '');
                        const unit = Number.parseFloat(rawUnit.replace(/,/g, '')) || 0;
                        const fee =
                          Number.parseFloat((pricingConfig?.deliveryFee || '0').replace(/,/g, '')) ||
                          0;
                        const total = unit * orderQuantity + fee;
                        return (
                          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-xs font-semibold text-[#0f172a]">Quantity</p>
                                <p className="text-[11px] text-slate-500">
                                  Need extra cards for yourself or team?
                                </p>
                              </div>
                              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1">
                                <button
                                  type="button"
                                  onClick={() => setOrderQuantity((q) => Math.max(1, q - 1))}
                                  disabled={orderQuantity <= 1}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-7 text-center font-mono-tech text-xs font-bold text-[#0f172a]">
                                  {orderQuantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setOrderQuantity((q) => Math.min(20, q + 1))}
                                  disabled={orderQuantity >= 20}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="border-t border-slate-200/80 pt-2.5 space-y-1 text-xs">
                              <div className="flex items-center justify-between text-slate-600">
                                <span>
                                  {selectedProd.name} × {orderQuantity}
                                </span>
                                <span className="font-mono-tech">
                                  {currency} {(unit * orderQuantity).toLocaleString()}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-slate-600">
                                <span>Delivery</span>
                                <span className="font-mono-tech">
                                  {fee > 0 ? `${currency} ${fee.toLocaleString()}` : 'Free / Confirmed on call'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between pt-1 text-sm font-bold text-[#0f172a]">
                                <span>Total (Pay on Delivery)</span>
                                <span className="font-mono-tech">
                                  {currency} {total.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      <button
                        type="submit"
                        disabled={orderSubmitting}
                        className="w-full rounded-xl bg-[#000000] py-3 text-sm font-medium text-[#FAFAFA] transition hover:bg-[#262626] disabled:opacity-60 cursor-pointer"
                      >
                        {orderSubmitting ? 'Sending Order Enquiry…' : 'Send Order Enquiry'}
                      </button>
                    </form>
                  ))}
              </div>
            )}

            {/* Shared Visitor Contacts Inbox */}
            {activeSection === 'contacts' && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0f172a] text-white">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold tracking-tight text-[#0f172a]">
                        Shared Contacts
                      </h2>
                      <p className="text-xs text-slate-500">
                        People who tapped &ldquo;Share your contact&rdquo; on your public page.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 font-mono-tech text-xs font-semibold text-slate-600">
                      {visitorContacts.length} {visitorContacts.length === 1 ? 'contact' : 'contacts'}
                    </span>
                    {visitorContacts.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadCsv(
                            `${profile.handle || 'eazzzyconnect'}-contacts.csv`,
                            ['Name', 'Phone', 'Email', 'Note', 'Date'],
                            visitorContacts.map((c) => [
                              c.name,
                              c.phone,
                              c.email || '',
                              c.note || '',
                              c.createdAt,
                            ])
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export CSV
                      </button>
                    )}
                  </div>
                </div>

                {!profile.allowContactBack && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs text-sky-900">
                    <span>
                      Turn on <span className="font-semibold">Allow visitors to leave their contact</span> in Bio &amp; Details to show the exchange button on your page.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSection('profile')}
                      className="rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e293b] cursor-pointer"
                    >
                      Enable now
                    </button>
                  </div>
                )}

                {visitorContacts.length === 0 ? (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-10 text-center">
                    <Users className="mx-auto h-7 w-7 text-slate-400" />
                    <p className="mt-3 text-sm font-bold text-[#0f172a]">No shared contacts yet</p>
                    <p className="mt-1 text-xs text-slate-500">
                      When someone taps your NFC card and shares their details back, they&apos;ll appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50/40">
                    {visitorContacts.map((c) => {
                      const waDigits = c.phone.replace(/[^\d]/g, '');
                      return (
                        <div
                          key={c.id}
                          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0f172a]">{c.name}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3 w-3 text-slate-400" />
                                {c.phone}
                              </span>
                              {c.email && (
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="h-3 w-3 text-slate-400" />
                                  {c.email}
                                </span>
                              )}
                              <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                            </div>
                            {c.note && (
                              <p className="mt-1.5 text-xs text-slate-500">&ldquo;{c.note}&rdquo;</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <a
                              href={`tel:${c.phone}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Phone className="h-3 w-3" />
                              Call
                            </a>
                            {waDigits.length >= 7 && (
                              <a
                                href={`https://wa.me/${waDigits}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <MessageCircle className="h-3 w-3" />
                                WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => downloadVisitorVCard(c)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0f172a] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1e293b] cursor-pointer"
                            >
                              <Download className="h-3 w-3" />
                              Save .vcf
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Live Page Preview (visible on desktop when menu is open, or on mobile when Preview tab is active) */}
          {(activeSection === null || mobileTab === 'preview') && (
            <div
              className={`lg:order-2 lg:col-span-8 ${mobileTab === 'edit' ? 'hidden lg:block' : 'block'
                }`}
            >
              <div className="lg:sticky lg:top-24 rounded-3xl border border-slate-200/80 bg-[#eef3f8]/70 p-4 sm:p-5 flex flex-col items-center">
                <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-[10px] tracking-widest uppercase text-slate-500">
                      Live Preview
                    </span>
                    {profile.isPaused && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        <PauseCircle className="h-3 w-3" />
                        Page Paused
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy link ({profile.handle || 'you'})
                        </>
                      )}
                    </button>
                  </div>

                  <div className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 shadow-xs">
                    {THEMES.map((id) => {
                      const active = (profile.theme || 'minimal') === id;
                      const isDark = id === 'midnight';
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateField('theme', id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${active
                            ? 'bg-[#0f172a] text-white shadow-xs'
                            : 'text-slate-600 hover:text-[#0f172a]'
                            }`}
                        >
                          {isDark ? (
                            <Moon className="h-3 w-3" />
                          ) : (
                            <Sun className="h-3 w-3" />
                          )}
                          {isDark ? 'Dark' : 'Light'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm">
                  <AboutPage profile={profile} frame previewOnly />
                </div>
              </div>
            </div>
          )}
        </div>
      </div >

      {pendingCrop && (
        <ImageCropModal
          imageSrc={pendingCrop.src}
          naturalWidth={pendingCrop.width}
          naturalHeight={pendingCrop.height}
          target={pendingCrop.target}
          onCancel={() => setPendingCrop(null)}
          onConfirm={handleConfirmCrop}
        />
      )
      }
    </div >
  );
}
