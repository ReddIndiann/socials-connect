import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Image as ImageIcon,
  LifeBuoy,
  LogOut,
  Mail,
  MapPin,
  Package,
  PauseCircle,
  Phone,
  Plus,
  QrCode,
  Save,
  Search,
  Settings,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { ALL_THEMES, NFC_PRODUCTS, THEME_STYLES } from '../data/mockProfiles';
import { getInitials } from './ImageCropModal';
import {
  AppSettingsConfig,
  CardOrder,
  CardPricingConfig,
  OrderStatus,
  SocialLink,
  SocialPlatform,
  SupportMessage,
  SupportMessageStatus,
  ThemeId,
  UserProfile,
} from '../types';
import { AdminOrderDetail } from './AdminOrderDetail';
import { BrandMark } from './BrandLogo';
import { AboutPage } from './PublicProfileView';
import { PLATFORM_META } from './SocialIcon';
import { downloadCsv } from '../utils/csv';
import { isReservedHandle, normalizeAccentText } from '../utils/handles';

interface AdminOrdersProps {
  orders: CardOrder[];
  ordersLoading?: boolean;
  ordersError?: string;
  supportMessages?: SupportMessage[];
  onUpdateSupportStatus?: (id: string, status: SupportMessageStatus) => void;
  pricingConfig: CardPricingConfig;
  appSettings: AppSettingsConfig;
  onSavePricing: (config: CardPricingConfig) => Promise<void>;
  onSaveAppSettings: (settings: AppSettingsConfig) => Promise<void>;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  onUpdateOrder?: (id: string, patch: Partial<CardOrder>) => Promise<void> | void;
  onDeleteOrder?: (id: string) => Promise<void> | void;
  onBackToSite: () => void;
  onLogout: () => void;
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  programmed: 'bg-blue-50 text-blue-800 border-blue-200',
  shipped: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  delivered: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_CONFIRM_NOTE: Record<OrderStatus, string> = {
  pending: 'Move this order back to Pending (awaiting NFC programming)?',
  programmed: 'Confirm the NFC link has been written and the card artwork is ready?',
  shipped: 'Confirm this card has been dispatched for pay-on-delivery?',
  delivered: 'Confirm the customer received this card? Remember to mark Payment Status (Cash or MoMo) as well.',
  cancelled: 'Cancel this card order? It will remain in history marked as Cancelled.',
};

function canvasToBoundedJpeg(
  canvas: HTMLCanvasElement,
  maxBytes = 320_000,
  initialQuality = 0.82
): string {
  let quality = initialQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxBytes && quality > 0.45) {
    quality = Math.max(0.45, +(quality - 0.1).toFixed(2));
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

export function AdminOrders({
  orders,
  ordersLoading = false,
  ordersError = '',
  supportMessages = [],
  onUpdateSupportStatus,
  pricingConfig,
  appSettings,
  onSavePricing,
  onSaveAppSettings,
  onUpdateStatus,
  onUpdateOrder,
  onDeleteOrder,
  onBackToSite,
  onLogout,
}: AdminOrdersProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tab, setTab] = useState<'orders' | 'support' | 'users' | 'create' | 'settings'>('orders');
  const [supportFilter, setSupportFilter] = useState<'all' | SupportMessageStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    order: CardOrder;
    nextStatus: OrderStatus;
  } | null>(null);
  const [pendingDeleteOrder, setPendingDeleteOrder] = useState<CardOrder | null>(null);
  const [pendingDeleteProfile, setPendingDeleteProfile] = useState<UserProfile | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  const requestStatusChange = (order: CardOrder, nextStatus: OrderStatus) => {
    if (order.status === nextStatus) return;
    setPendingStatusChange({ order, nextStatus });
  };

  const confirmStatusChange = () => {
    if (!pendingStatusChange) return;
    onUpdateStatus(pendingStatusChange.order.id, pendingStatusChange.nextStatus);
    setPendingStatusChange(null);
  };

  const confirmDeleteOrder = async () => {
    if (!pendingDeleteOrder || !onDeleteOrder) return;
    const id = pendingDeleteOrder.id;
    setPendingDeleteOrder(null);
    setSelectedOrderId(null);
    await onDeleteOrder(id);
  };

  const confirmDeleteProfile = async () => {
    if (!pendingDeleteProfile) return;
    const handle = pendingDeleteProfile.handle;
    setPendingDeleteProfile(null);
    try {
      await deleteDoc(doc(db, 'profiles', handle));
      setAllProfiles((prev) => prev.filter((p) => p.handle !== handle));
    } catch (err: unknown) {
      setProfilesError(err instanceof Error ? err.message : 'Failed to delete profile.');
    }
  };
  const [orderSearch, setOrderSearch] = useState('');
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');

  useEffect(() => {
    if (tab !== 'users') return;
    setLoadingProfiles(true);
    setProfilesError('');
    getDocs(collection(db, 'profiles'))
      .then((snap) => {
        setAllProfiles(
          snap.docs
            .map((d) => d.data() as UserProfile)
            .filter((p) => !p.redirectTo && Boolean(p.handle))
        );
      })
      .catch((err: unknown) => {
        setProfilesError(err instanceof Error ? err.message : 'Failed to load profiles.');
      })
      .finally(() => setLoadingProfiles(false));
  }, [tab]);
  const [priceCurrency, setPriceCurrency] = useState(pricingConfig.currency || 'GH₵');
  const [priceMap, setPriceMap] = useState<Record<string, string>>(pricingConfig.prices);
  const [disabledIds, setDisabledIds] = useState<string[]>(pricingConfig.disabledIds || []);
  const [deliveryFee, setDeliveryFee] = useState(pricingConfig.deliveryFee || '0');
  const [deliveryNote, setDeliveryNote] = useState(
    pricingConfig.deliveryNote || 'No payment needed now — our team will confirm and you pay on delivery.'
  );
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingSaved, setPricingSaved] = useState(false);
  const [pricingError, setPricingError] = useState('');

  const [settingsDraft, setSettingsDraft] = useState<AppSettingsConfig>(appSettings);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    setPriceCurrency(pricingConfig.currency || 'GH₵');
    setPriceMap(pricingConfig.prices);
    setDisabledIds(pricingConfig.disabledIds || []);
    setDeliveryFee(pricingConfig.deliveryFee || '0');
    setDeliveryNote(
      pricingConfig.deliveryNote || 'No payment needed now — our team will confirm and you pay on delivery.'
    );
  }, [pricingConfig]);

  useEffect(() => {
    setSettingsDraft(appSettings);
  }, [appSettings]);

  const toggleProductStock = (productId: string) => {
    setDisabledIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleSaveCardPricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setPricingError('');
    setSavingPricing(true);
    try {
      await onSavePricing({
        currency: priceCurrency.trim() || 'GH₵',
        prices: priceMap,
        disabledIds,
        deliveryFee: deliveryFee.trim() || '0',
        deliveryNote: deliveryNote.trim(),
      });
      setPricingSaved(true);
      setTimeout(() => setPricingSaved(false), 2500);
    } catch (err: unknown) {
      setPricingError(
        err instanceof Error ? err.message : 'Failed to save card prices to Firestore.'
      );
    } finally {
      setSavingPricing(false);
    }
  };

  const handleSaveGeneralSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError('');
    setSavingSettings(true);
    try {
      await onSaveAppSettings(settingsDraft);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    } catch (err: unknown) {
      setSettingsError(
        err instanceof Error ? err.message : 'Failed to save settings to Firestore.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdminEmail = () => {
    const email = newAdminEmail.trim().toLowerCase();
    if (!email || !email.includes('@') || settingsDraft.adminEmails.includes(email)) return;
    setSettingsDraft((prev) => ({
      ...prev,
      adminEmails: [...prev.adminEmails, email],
    }));
    setNewAdminEmail('');
  };

  const handleRemoveAdminEmail = (email: string) => {
    const normalized = email.toLowerCase();
    if (normalized === 'a@gmail.com' || normalized === 'eazzzyconnect@gmail.com') return;
    setSettingsDraft((prev) => ({
      ...prev,
      adminEmails: prev.adminEmails.filter((e) => e !== email),
    }));
  };
  const createCleanAdminDraft = (): UserProfile => ({
    handle: '',
    displayName: '',
    headline: '',
    bio: '',
    email: '',
    phone: '',
    location: '',
    avatarUrl: '',
    coverUrl: '',
    showCover: true,
    spotlightLabel: '',
    spotlightUrl: '',
    theme: appSettings.defaultTheme || 'minimal',
    photoLayout: appSettings.defaultPhotoLayout || 'small-circle',
    links: [],
    nfcTaps: 0,
  });

  const [draft, setDraft] = useState<UserProfile>(() => createCleanAdminDraft());
  const [draftQrDataUrl, setDraftQrDataUrl] = useState('');
  const [qrModalProfile, setQrModalProfile] = useState<{
    profile: UserProfile;
    url: string;
    qrDataUrl: string;
  } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedUrl, setSavedUrl] = useState('');
  const [saveError, setSaveError] = useState('');

  const draftCleanHandle = (draft.handle || '').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
  const draftNfcUrl = draftCleanHandle
    ? `${(appSettings.nfcBaseUrl || 'https://eazzzyconnect.com').replace(/\/+$/, '')}/?u=${draftCleanHandle}`
    : '';

  useEffect(() => {
    if (!draftNfcUrl) {
      setDraftQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(draftNfcUrl, { width: 320, margin: 1 })
      .then((dataUrl) => {
        if (!cancelled) setDraftQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setDraftQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [draftNfcUrl]);

  const openUserQrModal = async (p: UserProfile, url: string) => {
    try {
      const qrDataUrl = await QRCode.toDataURL(url, { width: 360, margin: 1 });
      setQrModalProfile({ profile: p, url, qrDataUrl });
    } catch {
      setQrModalProfile({ profile: p, url, qrDataUrl: '' });
    }
  };

  const handleCopy = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveManualProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const handle = draft.handle.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (!handle || handle.length < 2) {
      setSaveError('Handle must be at least 2 characters.');
      return;
    }
    if (isReservedHandle(handle)) {
      setSaveError(`"@${handle}" is a reserved route name. Please pick another handle.`);
      return;
    }
    setSaveError('');
    setSavingProfile(true);
    try {
      const linkedEmail = (draft.ownerEmail || '').trim().toLowerCase();
      const cleanedDraft: UserProfile = {
        ...draft,
        handle,
        displayName: draft.displayName.trim(),
        headline: (draft.headline || '').trim(),
        bio: (draft.bio || '').trim(),
        phone: (draft.phone || '').trim(),
        location: (draft.location || '').trim(),
        spotlightLabel: (draft.spotlightLabel || '').trim(),
        spotlightUrl: (draft.spotlightUrl || '').trim(),
        ...(linkedEmail ? { ownerEmail: linkedEmail } : { ownerEmail: '' }),
      };
      const payload = Object.fromEntries(
        Object.entries(cleanedDraft).filter(([, v]) => v !== undefined)
      );
      await setDoc(doc(db, 'profiles', handle), payload);
      setAllProfiles((prev) => {
        const exists = prev.some((p) => p.handle === handle);
        return exists
          ? prev.map((p) => (p.handle === handle ? cleanedDraft : p))
          : [cleanedDraft, ...prev];
      });
      const base = (appSettings.nfcBaseUrl || 'https://eazzzyconnect.com').replace(/\/+$/, '');
      setSavedUrl(`${base}/${handle}`);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save user profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const addDraftLink = () => {
    const link: SocialLink = {
      id: Date.now().toString(),
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://instagram.com/',
    };
    setDraft((prev) => ({ ...prev, links: [...prev.links, link] }));
  };

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const programmedCount = orders.filter((o) => o.status === 'programmed').length;
  const shippedCount = orders.filter((o) => o.status === 'shipped').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const cancelledCount = orders.filter((o) => o.status === 'cancelled').length;

  const getOrderAmount = (o: CardOrder): number => {
    if (typeof o.totalAmount === 'number' && o.totalAmount > 0) return o.totalAmount;
    const match = o.cardName.match(/([0-9][0-9.,]*)/);
    const parsed = match ? Number.parseFloat(match[1].replace(/,/g, '')) : 0;
    return (Number.isFinite(parsed) ? parsed : 0) * (o.quantity || 1);
  };
  const collectedRevenue = orders
    .filter((o) => o.status !== 'cancelled' && (o.paymentStatus === 'cash' || o.paymentStatus === 'momo'))
    .reduce((sum, o) => sum + getOrderAmount(o), 0);
  const pendingCodAmount = orders
    .filter((o) => o.status !== 'cancelled' && (!o.paymentStatus || o.paymentStatus === 'unpaid'))
    .reduce((sum, o) => sum + getOrderAmount(o), 0);
  const revenueCurrency = pricingConfig.currency || 'GH₵';
  const openSupportCount = supportMessages.filter((m) => m.status === 'open').length;
  const filteredSupport = supportMessages.filter((m) =>
    supportFilter === 'all' ? true : m.status === supportFilter
  );
  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) ?? null
    : null;
  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.shippingName.toLowerCase().includes(q) ||
      o.handle.toLowerCase().includes(q) ||
      o.phone.toLowerCase().includes(q) ||
      o.shippingAddress.toLowerCase().includes(q) ||
      o.cardName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#eef3f8] flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-white flex flex-col justify-between">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between lg:justify-start gap-3 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <BrandMark variant="black" className="h-7 w-9" />
              <div>
                <p className="text-[15px] leading-tight text-[#09090b]">
                  <span className="font-extrabold tracking-[-0.04em]">eazzzy</span>
                  <span className="font-normal tracking-[-0.025em]">connect</span>
                </p>
                <p className="font-mono-tech text-[11px] text-slate-500">Admin Console</p>
              </div>
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={onBackToSite}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Site
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>

          <nav className="mt-4 flex lg:flex-col gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setTab('orders');
                setSelectedOrderId(null);
              }}
              className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${tab === 'orders'
                ? 'bg-[#0f172a] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#0f172a]'
                }`}
            >
              <span className="inline-flex items-center gap-2">
                <Package className="h-4 w-4" />
                Card Orders
              </span>
              {pendingCount > 0 && (
                <span className="rounded-full bg-[#60A5FA] px-2 py-0.5 text-[10px] text-white">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('support')}
              className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${tab === 'support'
                ? 'bg-[#0f172a] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#0f172a]'
                }`}
            >
              <span className="inline-flex items-center gap-2">
                <LifeBuoy className="h-4 w-4" />
                Support Inbox
              </span>
              {openSupportCount > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] text-white">
                  {openSupportCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('users')}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${tab === 'users'
                ? 'bg-[#021849] text-[#F4F7FB]'
                : 'text-[#4A5D7A] hover:bg-[#F4F7FB] hover:text-[#021849]'
                }`}
            >
              <Users className="h-4 w-4" />
              Users &amp; Links
            </button>

            <button
              type="button"
              onClick={() => setTab('create')}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${tab === 'create'
                ? 'bg-[#021849] text-[#F4F7FB]'
                : 'text-[#4A5D7A] hover:bg-[#F4F7FB] hover:text-[#021849]'
                }`}
            >
              <UserPlus className="h-4 w-4" />
              Add User Profile
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${tab === 'settings'
                ? 'bg-[#021849] text-[#F4F7FB]'
                : 'text-[#4A5D7A] hover:bg-[#F4F7FB] hover:text-[#021849]'
                }`}
            >
              <Settings className="h-4 w-4" />
              Settings &amp; Config
            </button>
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-1 border-t border-[#D6E0EE] p-4">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#4A5D7A] hover:bg-[#F4F7FB] hover:text-[#021849] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Site
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 w-full p-4 sm:p-8 lg:p-10 max-w-5xl">
        {tab === 'settings' ? (
          <div className="space-y-6 max-w-2xl">
            <div className="border-b border-[#D6E0EE] pb-4">
              <h1 className="font-display text-2xl font-bold text-[#021849]">
                Settings &amp; Config
              </h1>
              <p className="mt-1 text-sm text-[#4A5D7A]">
                Manage card pricing &amp; stock, order availability, support contacts, default page styles, and admin access.
              </p>
            </div>

            {/* 1. NFC Card Catalog & Pricing */}
            <form
              onSubmit={handleSaveCardPricing}
              className="rounded-2xl border border-[#D6E0EE] bg-white p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#021849]">
                    NFC Card Pricing &amp; Stock
                  </h2>
                  <p className="mt-0.5 text-xs text-[#4A5D7A]">
                    Updates prices, stock availability, and delivery note live for all customers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPriceCurrency('GH₵');
                    setPriceMap({
                      'plain-white': '150',
                      'plain-black': '180',
                      'custom-logo': '250',
                    });
                    setDisabledIds([]);
                    setDeliveryFee('0');
                    setDeliveryNote(
                      'No payment needed now — our team will confirm and you pay on delivery.'
                    );
                  }}
                  className="text-xs font-medium text-[#4A5D7A] hover:text-[#021849] hover:underline cursor-pointer"
                >
                  Reset defaults
                </button>
              </div>

              {pricingError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {pricingError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                    Currency Symbol
                  </label>
                  <input
                    type="text"
                    value={priceCurrency}
                    onChange={(e) => setPriceCurrency(e.target.value)}
                    placeholder="GH₵"
                    maxLength={8}
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-sm font-semibold text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                    Delivery Fee ({priceCurrency.trim() || 'GH₵'})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(e.target.value.replace(/[^0-9.,]/g, ''))}
                    placeholder="0"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-sm font-semibold text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                    Delivery / Payment Note
                  </label>
                  <input
                    type="text"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="Pay on delivery · 1–2 days in Accra"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {NFC_PRODUCTS.map((product) => {
                  const amount = priceMap[product.id] ?? '';
                  const inStock = !disabledIds.includes(product.id);
                  return (
                    <div
                      key={product.id}
                      className={`flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                        inStock
                          ? 'border-[#D6E0EE] bg-[#F4F7FB]/70'
                          : 'border-slate-200 bg-slate-100/70 opacity-80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-[#021849]">{product.name}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              inStock
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {inStock ? 'In stock' : 'Out of stock'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#4A5D7A]">{product.tagline}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#4A5D7A]">
                            {priceCurrency.trim() || 'GH₵'}
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={amount}
                            onChange={(e) =>
                              setPriceMap((prev) => ({
                                ...prev,
                                [product.id]: e.target.value.replace(/[^0-9.,]/g, ''),
                              }))
                            }
                            placeholder="150"
                            className="w-24 rounded-xl border border-[#CBD7E8] bg-white px-3 py-1.5 text-sm font-semibold text-[#021849] outline-none focus:border-[#021849]"
                          />
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={inStock}
                          aria-label={`Toggle stock for ${product.name}`}
                          onClick={() => toggleProductStock(product.id)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${
                            inStock ? 'bg-[#0f172a]' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                              inStock ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-[#4A5D7A]">
                  Saved to Firestore (<span className="font-mono-tech">settings/pricing</span>)
                </p>
                <button
                  type="submit"
                  disabled={savingPricing}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#021849] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#072466] disabled:opacity-60 cursor-pointer"
                >
                  {pricingSaved ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
                  {savingPricing ? 'Saving…' : pricingSaved ? 'Catalog Saved' : 'Save Pricing & Stock'}
                </button>
              </div>
            </form>

            {/* 2. Orders, Support, Public URL, Defaults & Admin Access */}
            <form
              onSubmit={handleSaveGeneralSettings}
              className="rounded-2xl border border-[#D6E0EE] bg-white p-5 sm:p-6 space-y-6"
            >
              <div>
                <h2 className="font-display text-base font-bold text-[#021849]">
                  Storefront, Defaults &amp; Team Access
                </h2>
                <p className="mt-0.5 text-xs text-[#4A5D7A]">
                  Synced live across onboarding, customer order tracking, QR codes, and Admin Console.
                </p>
              </div>

              {settingsError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {settingsError}
                </div>
              )}

              {/* Accepting Orders Toggle */}
              <div className="rounded-xl border border-[#D6E0EE] bg-[#F4F7FB]/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#021849]">Accepting New NFC Card Orders</p>
                    <p className="text-[11px] text-[#4A5D7A]">
                      Turn off temporarily if you&apos;re out of blank cards or on break.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsDraft.acceptingOrders}
                    aria-label="Accepting new NFC card orders"
                    onClick={() =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        acceptingOrders: !prev.acceptingOrders,
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                      settingsDraft.acceptingOrders ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                        settingsDraft.acceptingOrders ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {!settingsDraft.acceptingOrders && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#4A5D7A]">
                      Paused Orders Message (shown to customers)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.pausedOrdersMessage}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          pausedOrdersMessage: e.target.value,
                        }))
                      }
                      placeholder="We are temporarily restocking NFC cards. Please check back soon!"
                      className="w-full rounded-xl border border-[#CBD7E8] bg-white px-3.5 py-2 text-xs text-[#021849] outline-none focus:border-[#021849]"
                    />
                  </div>
                )}
              </div>

              {/* Support Contact Info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                    Business Support WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={settingsDraft.supportWhatsapp}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({ ...prev, supportWhatsapp: e.target.value }))
                    }
                    placeholder="+233 24 000 0000"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                  <p className="mt-1 text-[11px] text-[#4A5D7A]">
                    Adds a WhatsApp support button on customer order cards.
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                    Support Email
                  </label>
                  <input
                    type="email"
                    value={settingsDraft.supportEmail}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({ ...prev, supportEmail: e.target.value }))
                    }
                    placeholder="contact@eazzzyconnect.com"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
              </div>

              {/* NFC Base URL */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                  Production NFC Base URL
                </label>
                <input
                  type="url"
                  required
                  value={settingsDraft.nfcBaseUrl}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, nfcBaseUrl: e.target.value }))
                  }
                  placeholder="https://eazzzyconnect.com"
                  className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 font-mono-tech text-xs text-[#021849] outline-none focus:border-[#021849]"
                />
                <p className="mt-1 text-[11px] text-[#4A5D7A]">
                  Cards &amp; QR codes resolve as{' '}
                  <span className="font-mono-tech">
                    {(settingsDraft.nfcBaseUrl || 'https://eazzzyconnect.com').replace(/\/+$/, '')}/?u=handle
                  </span>
                </p>
              </div>

              {/* Default Theme & Layout for new users */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                    Default Page Theme (New Users)
                  </label>
                  <select
                    value={settingsDraft.defaultTheme}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        defaultTheme: e.target.value as ThemeId,
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none"
                  >
                    <option value="minimal">Light (Warm Paper)</option>
                    <option value="midnight">Dark</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                    Default Page Layout (New Users)
                  </label>
                  <select
                    value={settingsDraft.defaultPhotoLayout}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        defaultPhotoLayout: e.target.value as AppSettingsConfig['defaultPhotoLayout'],
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none"
                  >
                    <option value="small-circle">Small Circle</option>
                    <option value="split">Compact Split</option>
                    <option value="large-circle">Large Circle</option>
                    <option value="banner">Full Banner</option>
                  </select>
                </div>
              </div>

              {/* Authorized Admin Emails */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#4A5D7A]">
                  Authorized Admin Accounts
                </label>
                <div className="flex flex-wrap gap-2">
                  {settingsDraft.adminEmails.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD7E8] bg-[#F4F7FB] px-3 py-1 font-mono-tech text-xs text-[#021849]"
                    >
                      {email}
                      {email === 'a@gmail.com' || email === 'eazzzyconnect@gmail.com' ? (
                        <span className="text-[10px] font-sans font-semibold text-slate-400">
                          (owner)
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRemoveAdminEmail(email)}
                          className="ml-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Remove admin ${email}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddAdminEmail();
                      }
                    }}
                    placeholder="staff@example.com"
                    className="flex-1 rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-xs text-[#021849] outline-none focus:border-[#021849]"
                  />
                  <button
                    type="button"
                    onClick={handleAddAdminEmail}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#CBD7E8] bg-white px-3.5 py-2 text-xs font-semibold text-[#021849] hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Admin
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#D6E0EE] bg-[#F4F7FB] p-3.5 text-xs text-[#4A5D7A] space-y-1">
                <p className="font-semibold text-[#021849]">Firebase Project</p>
                <p className="font-mono-tech text-[11px]">Project ID: one-tap-9d82b</p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-[#4A5D7A]">
                  Saved to Firestore (<span className="font-mono-tech">settings/app</span>)
                </p>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#021849] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#072466] disabled:opacity-60 cursor-pointer"
                >
                  {settingsSaved ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
                  {savingSettings ? 'Saving…' : settingsSaved ? 'Settings Saved' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        ) : tab === 'support' ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#0f172a]">
                  Support Inbox
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Messages submitted from the Contact &amp; Support form across your site.
                </p>
              </div>
              <div className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5">
                {(['all', 'open', 'resolved'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSupportFilter(f)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                      supportFilter === f
                        ? 'bg-[#0f172a] text-white'
                        : 'text-slate-600 hover:text-[#0f172a]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredSupport.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center">
                <LifeBuoy className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-3 font-display text-base font-bold text-[#0f172a]">
                  {supportMessages.length === 0 ? 'No support messages yet' : 'No messages in this filter'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  When customers contact support, their messages will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSupport.map((msg) => {
                  const isOpen = msg.status === 'open';
                  return (
                    <div
                      key={msg.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3.5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-base font-bold text-[#0f172a]">
                              {msg.name}
                            </h2>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                isOpen
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {msg.status}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                              {msg.topic}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {msg.email}
                            {msg.handle ? ` · @${msg.handle}` : ''} · {msg.createdAt}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a
                            href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.topic} — eazzzyconnect Support`)}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            Reply
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopy(`msg-${msg.id}`, msg.email)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {copiedId === `msg-${msg.id}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Email
                              </>
                            )}
                          </button>
                          {onUpdateSupportStatus && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSupportStatus(msg.id, isOpen ? 'resolved' : 'open')
                              }
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                isOpen
                                  ? 'bg-[#0f172a] text-white hover:bg-[#1e293b]'
                                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                              {isOpen ? 'Mark Resolved' : 'Reopen'}
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-700">
                        {msg.message}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : tab === 'users' ? (
          <div className="space-y-6">
            <div className="border-b border-[#D6E0EE] pb-4">
              <h1 className="font-display text-2xl font-bold text-[#021849]">
                Users &amp; Generated Links
              </h1>
              <p className="mt-1 text-sm text-[#4A5D7A]">
                All profiles saved in Firestore and their active NFC links.
              </p>
            </div>

            {profilesError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
                {profilesError}
              </div>
            ) : loadingProfiles ? (
              <div className="rounded-2xl border border-[#D6E0EE] bg-white p-8 text-center text-xs text-[#4A5D7A]">
                Loading users…
              </div>
            ) : allProfiles.length === 0 ? (
              <div className="rounded-2xl border border-[#D6E0EE] bg-white p-8 text-center text-xs text-[#4A5D7A]">
                No saved user profiles found in Firestore yet.
              </div>
            ) : (
              <div className="space-y-3">
                {allProfiles.map((p) => {
                  const url = `${(appSettings.nfcBaseUrl || 'https://eazzzyconnect.com').replace(/\/+$/, '')}/?u=${p.handle}`;
                  return (
                    <div
                      key={p.handle}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#D6E0EE] bg-white p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {p.avatarUrl ? (
                          <img
                            src={p.avatarUrl}
                            alt={p.displayName}
                            className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#D6E0EE]"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D6E0EE] bg-[#e2eaf4] text-xs font-bold text-[#1e3a5f]">
                            {getInitials(p.displayName || p.handle) || '?'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-display text-sm font-bold text-[#021849] truncate">
                              {p.displayName || p.handle}
                            </p>
                            {p.ownerId ? (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Claimed
                              </span>
                            ) : p.ownerEmail ? (
                              <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                Invited: {p.ownerEmail}
                              </span>
                            ) : (
                              <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                Unclaimed
                              </span>
                            )}
                            {p.isPaused && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                <PauseCircle className="h-3 w-3" />
                                Paused
                              </span>
                            )}
                          </div>
                          <p className="font-mono-tech text-[11px] text-[#4A5D7A] truncate">
                            @{p.handle} · {p.nfcTaps ?? 0} taps · {p.links?.length ?? 0} links
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(p.handle, url)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#021849] px-3 py-2 text-xs font-medium text-[#F4F7FB] hover:bg-[#072466] cursor-pointer"
                        >
                          {copiedId === p.handle ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Link
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void openUserQrModal(p, url)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#CBD7E8] bg-white px-3 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer"
                          title="View & download QR code"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft({ ...p });
                            setTab('create');
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#CBD7E8] bg-white px-3 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer"
                        >
                          Edit
                        </button>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8]"
                        >
                          Open <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteProfile(p)}
                          className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50 cursor-pointer"
                          aria-label={`Delete @${p.handle}`}
                          title="Delete profile"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : tab === 'create' ? (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Form */}
            <form
              onSubmit={handleSaveManualProfile}
              className="lg:col-span-7 rounded-2xl border border-[#D6E0EE] bg-white p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#021849]">
                  Create / Update User Profile
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(createCleanAdminDraft());
                    setSavedUrl('');
                    setSaveError('');
                  }}
                  className="rounded-lg border border-[#CBD7E8] bg-[#F4F7FB] px-3 py-1.5 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer"
                >
                  Clear Form
                </button>
              </div>

              {saveError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {saveError}
                </div>
              )}

              {savedUrl && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                  <span className="font-mono-tech truncate">Saved: {savedUrl}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy('manual', savedUrl)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-white cursor-pointer"
                    >
                      {copiedId === 'manual' ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedId === 'manual' ? 'Copied' : 'Copy'}
                    </button>
                    <a
                      href={savedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-800"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

              {/* Photo & Cover Upload */}
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  {draft.avatarUrl ? (
                    <img
                      src={draft.avatarUrl}
                      alt={draft.displayName || 'User'}
                      className="h-14 w-14 shrink-0 rounded-full object-cover border border-[#D6E0EE]"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#D6E0EE] bg-[#e2eaf4] text-sm font-bold text-[#1e3a5f]">
                      {getInitials(draft.displayName || draft.handle) || '?'}
                    </div>
                  )}
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {draft.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result !== 'string') return;
                          const img = new Image();
                          img.onload = () => {
                            const size = 400;
                            const canvas = document.createElement('canvas');
                            canvas.width = size;
                            canvas.height = size;
                            const ctx = canvas.getContext('2d');
                            if (!ctx) return;
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, size, size);
                            const min = Math.min(img.width, img.height);
                            const sx = (img.width - min) / 2;
                            const sy = (img.height - min) / 2;
                            ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
                            setDraft((prev) => ({
                              ...prev,
                              avatarUrl: canvasToBoundedJpeg(canvas, 200_000, 0.82),
                            }));
                            setSaveError('');
                          };
                          img.src = reader.result;
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-4">
                  {draft.coverUrl && (
                    <img
                      src={draft.coverUrl}
                      alt="Cover preview"
                      className="h-12 w-20 shrink-0 rounded-xl object-cover border border-[#D6E0EE]"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {draft.coverUrl ? 'Change Cover' : 'Upload Cover Photo (optional)'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result !== 'string') return;
                          const img = new Image();
                          img.onload = () => {
                            const maxW = 1200;
                            const maxH = 600;
                            const scale = Math.min(1, maxW / img.width, maxH / img.height);
                            const w = Math.max(1, Math.round(img.width * scale));
                            const h = Math.max(1, Math.round(img.height * scale));
                            const canvas = document.createElement('canvas');
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            if (!ctx) return;
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, w, h);
                            ctx.drawImage(img, 0, 0, w, h);
                            setDraft((prev) => ({
                              ...prev,
                              coverUrl: canvasToBoundedJpeg(canvas, 320_000, 0.8),
                            }));
                            setSaveError('');
                          };
                          img.src = reader.result;
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {draft.coverUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, coverUrl: '' }))}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#4A5D7A] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">Handle *</label>
                  <input
                    type="text"
                    required
                    value={draft.handle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        handle: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''),
                      })
                    }
                    placeholder="johndoe"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">
                    Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.displayName}
                    onChange={(e) => {
                      const name = e.target.value;
                      const prevSlug = normalizeAccentText(draft.displayName)
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '')
                        .slice(0, 24);
                      const nextSlug = normalizeAccentText(name)
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '')
                        .slice(0, 24);
                      const shouldAuto = !draft.handle || draft.handle === prevSlug;
                      setDraft({
                        ...draft,
                        displayName: name,
                        handle: shouldAuto ? nextSlug : draft.handle,
                      });
                    }}
                    placeholder="John Doe"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">
                    One-Line Headline / Role
                  </label>
                  <input
                    type="text"
                    value={draft.headline || ''}
                    onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                    placeholder="e.g. Founder & Creative Director"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">
                    Link to User Account Email <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={draft.ownerEmail || ''}
                    onChange={(e) => setDraft({ ...draft, ownerEmail: e.target.value })}
                    placeholder="customer@gmail.com"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                  <p className="mt-1 text-[11px] text-[#4A5D7A]">
                    When this customer signs in or signs up with this email, this profile will automatically link to their account.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">Phone</label>
                  <input
                    type="tel"
                    value={draft.phone || ''}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    placeholder="+1 555 0123"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">Location</label>
                  <input
                    type="text"
                    value={draft.location || ''}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    placeholder="Accra, GH"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">
                    Spotlight Button Label <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={draft.spotlightLabel || ''}
                    onChange={(e) => setDraft({ ...draft, spotlightLabel: e.target.value })}
                    placeholder="Book a Call / Visit Website"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">
                    Spotlight Button URL <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="url"
                    value={draft.spotlightUrl || ''}
                    onChange={(e) => setDraft({ ...draft, spotlightUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">Page Theme</label>
                <select
                  value={draft.theme}
                  onChange={(e) => setDraft({ ...draft, theme: e.target.value as ThemeId })}
                  className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none"
                >
                  {ALL_THEMES.map((id) => (
                    <option key={id} value={id}>
                      {THEME_STYLES[id].name} — {THEME_STYLES[id].desc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">Bio</label>
                <textarea
                  rows={2}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none focus:border-[#021849]"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#4A5D7A]">Social Links</label>
                  <button
                    type="button"
                    onClick={addDraftLink}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#021849] px-2.5 py-1 text-xs font-medium text-[#F4F7FB] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Link
                  </button>
                </div>
                {draft.links.map((l) => (
                  <div key={l.id} className="grid gap-2 sm:grid-cols-12 items-center">
                    <select
                      value={l.platform}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          links: draft.links.map((x) =>
                            x.id === l.id ? { ...x, platform: e.target.value as SocialPlatform } : x
                          ),
                        })
                      }
                      className="sm:col-span-3 rounded-lg border border-[#CBD7E8] bg-[#F4F7FB] px-2.5 py-2 text-xs"
                    >
                      {(Object.keys(PLATFORM_META) as SocialPlatform[]).map((p) => (
                        <option key={p} value={p}>
                          {PLATFORM_META[p].label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={l.label}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          links: draft.links.map((x) =>
                            x.id === l.id ? { ...x, label: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Label"
                      className="sm:col-span-4 rounded-lg border border-[#CBD7E8] bg-[#F4F7FB] px-2.5 py-2 text-xs"
                    />
                    <input
                      type="url"
                      value={l.url}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          links: draft.links.map((x) =>
                            x.id === l.id ? { ...x, url: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="https://..."
                      className="sm:col-span-4 rounded-lg border border-[#CBD7E8] bg-[#F4F7FB] px-2.5 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, links: draft.links.filter((x) => x.id !== l.id) })
                      }
                      className="sm:col-span-1 p-1.5 text-[#4A5D7A] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#60A5FA] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-60 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {savingProfile ? 'Saving…' : 'Save User to Firestore'}
              </button>
            </form>

            {/* Right: QR Code + Live Preview */}
            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-24 space-y-5">
                {/* Printable QR Code & NFC Link */}
                <div className="rounded-3xl border border-[#D6E0EE] bg-white p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 font-display text-sm font-bold text-[#021849]">
                        <QrCode className="h-4 w-4 text-[#2563eb]" />
                        NFC Link &amp; Printable QR Code
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#4A5D7A]">
                        Updates live as you enter a handle. Ready for card printing.
                      </p>
                    </div>
                  </div>

                  {draftQrDataUrl && draftNfcUrl ? (
                    <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#D6E0EE] bg-[#F4F7FB]/80 p-4 sm:flex-row">
                      <img
                        src={draftQrDataUrl}
                        alt={`QR code for @${draftCleanHandle}`}
                        className="h-28 w-28 shrink-0 rounded-xl border border-[#D6E0EE] bg-white p-2 shadow-2xs"
                      />
                      <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
                        <p className="truncate font-mono-tech text-xs font-semibold text-[#021849]">
                          {draftNfcUrl}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                          <a
                            href={draftQrDataUrl}
                            download={`${draftCleanHandle}-qr.png`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#021849] px-3 py-2 text-xs font-semibold text-white hover:bg-[#072466]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download QR
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopy('draft-nfc', draftNfcUrl)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD7E8] bg-white px-3 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer"
                          >
                            {copiedId === 'draft-nfc' ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy Link
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#CBD7E8] bg-[#F4F7FB]/70 px-4 py-6 text-center text-xs text-[#4A5D7A]">
                      Enter a <span className="font-semibold text-[#021849]">Handle</span> on the
                      left to generate this user&apos;s scannable QR code and NFC link.
                    </div>
                  )}
                </div>

                {/* Live Customer Profile Preview */}
                <div className="rounded-3xl border border-[#D6E0EE] bg-[#EAF0F8]/60 p-5 sm:p-6 flex flex-col items-center">
                  <span className="mb-4 font-mono-tech text-[10px] tracking-widest uppercase text-[#4A5D7A]">
                    Customer Preview
                  </span>
                  <div className="w-full overflow-hidden rounded-2xl border border-[#D6E0EE] shadow-sm">
                    <AboutPage profile={draft} frame />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : selectedOrder ? (
          <AdminOrderDetail
            order={selectedOrder}
            nfcBaseUrl={appSettings.nfcBaseUrl}
            onBack={() => setSelectedOrderId(null)}
            onUpdateStatus={(_id, nextStatus) => requestStatusChange(selectedOrder, nextStatus)}
            onUpdateOrder={onUpdateOrder}
            onDeleteOrder={onDeleteOrder ? (ord) => setPendingDeleteOrder(ord) : undefined}
          />
        ) : (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#0f172a]">
                  Card Orders
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Review NFC card enquiries, program links, collect COD payments, and export dispatch sheets.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {filteredOrders.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `eazzzyconnect-orders-${statusFilter}.csv`,
                        [
                          'Order ID',
                          'Date',
                          'Customer',
                          'Handle',
                          'Phone',
                          'Delivery Address',
                          'Card',
                          'Qty',
                          'Total',
                          'Status',
                          'Payment',
                          'Note',
                        ],
                        filteredOrders.map((o) => [
                          `#${o.id.slice(-6)}`,
                          o.createdAt,
                          o.shippingName,
                          `@${o.handle}`,
                          o.phone,
                          o.shippingAddress,
                          o.cardName,
                          o.quantity || 1,
                          `${o.currency || revenueCurrency} ${getOrderAmount(o)}`,
                          o.status,
                          o.paymentStatus || 'unpaid',
                          o.adminNote || '',
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV ({filteredOrders.length})
                  </button>
                )}
                <span className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 font-mono-tech text-xs font-semibold text-slate-600">
                  {orders.length} total
                </span>
              </div>
            </div>

            {/* Revenue & COD Summary */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4">
                <span className="text-xs font-semibold text-emerald-800">Collected Revenue (Paid)</span>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-950">
                  {revenueCurrency} {collectedRevenue.toLocaleString()}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4">
                <span className="text-xs font-semibold text-amber-800">Pending Pay-on-Delivery (Unpaid)</span>
                <p className="mt-1 font-display text-2xl font-bold text-amber-950">
                  {revenueCurrency} {pendingCodAmount.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Clickable Status Filter Stats */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { id: 'all' as const, label: 'All', count: orders.length, dot: 'bg-slate-400' },
                { id: 'pending' as const, label: 'Pending', count: pendingCount, dot: 'bg-amber-500' },
                { id: 'programmed' as const, label: 'Programmed', count: programmedCount, dot: 'bg-blue-500' },
                { id: 'shipped' as const, label: 'Shipped', count: shippedCount, dot: 'bg-emerald-500' },
                { id: 'delivered' as const, label: 'Delivered', count: deliveredCount, dot: 'bg-emerald-700' },
                { id: 'cancelled' as const, label: 'Cancelled', count: cancelledCount, dot: 'bg-red-500' },
              ].map((stat) => {
                const active = statusFilter === stat.id;
                return (
                  <button
                    key={stat.id}
                    type="button"
                    onClick={() => setStatusFilter(stat.id)}
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer ${active
                      ? 'border-[#0f172a] bg-white ring-1 ring-[#0f172a] shadow-xs'
                      : 'border-slate-200/80 bg-white/90 hover:border-slate-300 hover:bg-white'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">{stat.label}</span>
                      <span className={`h-2 w-2 rounded-full ${stat.dot}`} />
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-[#0f172a]">
                      {stat.count}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Search Bar */}
            {orders.length > 0 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by customer name, @handle, phone, card type, or location…"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f172a] outline-none placeholder:text-slate-400 focus:border-[#0f172a]"
                />
              </div>
            )}

            {ordersError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {ordersError}
              </div>
            )}

            {ordersLoading && orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-xs text-slate-500">
                Loading card requests…
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center">
                <Package className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-3 font-display text-base font-bold text-[#0f172a]">
                  No card requests yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  When users request an NFC card from the Profile Builder, their orders will appear
                  here in real time.
                </p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center">
                <p className="font-display text-sm font-bold text-[#0f172a]">
                  No matching orders
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try clearing your search or switching the status filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setOrderSearch('');
                  }}
                  className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const base = (appSettings.nfcBaseUrl || 'https://eazzzyconnect.com').replace(/\/+$/, '');
                  const nfcLink = `${base}/?u=${order.handle}`;
                  const cardAccent =
                    order.cardId === 'plain-black'
                      ? 'bg-zinc-900 text-white border-zinc-800'
                      : order.cardId === 'custom-logo'
                        ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-blue-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200';

                  return (
                    <div
                      key={order.id}
                      onClick={() => setSelectedOrderId(order.id)}
                      className="group rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:border-slate-300 hover:shadow-md cursor-pointer"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        {/* Left: Card swatch + Customer Summary */}
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div
                            className={`flex h-11 w-14 shrink-0 items-center justify-center rounded-xl border shadow-xs ${cardAccent}`}
                          >
                            {order.logoUrl ? (
                              <img
                                src={order.logoUrl}
                                alt="Logo"
                                className="h-7 w-7 rounded object-contain bg-white/95 p-0.5"
                              />
                            ) : (
                              <CreditCard className="h-4 w-4 opacity-80" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="font-display text-base font-bold text-[#0f172a] group-hover:text-[#2563eb] transition-colors">
                                {order.shippingName}
                              </h2>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_STYLE[order.status]}`}
                              >
                                {order.status}
                              </span>
                              {order.paymentStatus && order.paymentStatus !== 'unpaid' && (
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                                  Paid · {order.paymentStatus}
                                </span>
                              )}
                              {order.quantity && order.quantity > 1 && (
                                <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-slate-700">
                                  ×{order.quantity}
                                </span>
                              )}
                              {order.logoUrl && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-100">
                                  <ImageIcon className="h-3 w-3" />
                                  Logo attached
                                </span>
                              )}
                            </div>

                            <p className="mt-0.5 text-xs text-slate-600">
                              <span className="font-medium text-slate-800">{order.cardName}</span> ·{' '}
                              <span className="font-mono-tech text-slate-500">@{order.handle}</span> ·{' '}
                              <span>{order.createdAt}</span>
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3 w-3 text-slate-400" />
                                {order.phone}
                              </span>
                              <span className="inline-flex items-center gap-1 truncate max-w-xs">
                                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                                <span className="truncate">{order.shippingAddress}</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right: Quick Actions */}
                        <div
                          className="flex flex-wrap items-center gap-2 shrink-0 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleCopy(order.id, nfcLink)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            {copiedId === order.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Wifi className="h-3.5 w-3.5 rotate-90 text-[#2563eb]" />
                                Copy Link
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1e293b] cursor-pointer"
                          >
                            View &amp; Process
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status Change Confirmation Modal */}
      {pendingStatusChange && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm status change"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-200">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0f172a]">
                    Confirm Status Change
                  </h3>
                  <p className="text-xs text-slate-500">
                    {pendingStatusChange.order.shippingName} · @{pendingStatusChange.order.handle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingStatusChange(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close confirmation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3.5">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[pendingStatusChange.order.status]}`}
              >
                {pendingStatusChange.order.status}
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[pendingStatusChange.nextStatus]}`}
              >
                {pendingStatusChange.nextStatus}
              </span>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              {STATUS_CONFIRM_NOTE[pendingStatusChange.nextStatus]}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingStatusChange(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmStatusChange}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Confirm Change
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Order Confirmation Modal */}
      {pendingDeleteOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete order"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-200">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0f172a]">
                    Delete Order?
                  </h3>
                  <p className="text-xs text-slate-500">
                    {pendingDeleteOrder.shippingName} · @{pendingDeleteOrder.handle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteOrder(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close confirmation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              This permanently removes order{' '}
              <span className="font-mono-tech font-semibold text-slate-800">
                #{pendingDeleteOrder.id.slice(-6)}
              </span>{' '}
              ({pendingDeleteOrder.cardName}) from Firestore. This cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteOrder(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteOrder()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
      {/* User QR Code Modal */}
      {qrModalProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="User QR Code"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
            <div className="flex items-start justify-between gap-2 text-left">
              <div>
                <h3 className="font-display text-base font-bold text-[#0f172a]">
                  {qrModalProfile.profile.displayName || `@${qrModalProfile.profile.handle}`}
                </h3>
                <p className="font-mono-tech text-xs text-slate-500">
                  @{qrModalProfile.profile.handle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrModalProfile(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close QR modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {qrModalProfile.qrDataUrl && (
              <div className="mt-5 flex justify-center">
                <img
                  src={qrModalProfile.qrDataUrl}
                  alt={`QR code for @${qrModalProfile.profile.handle}`}
                  className="h-52 w-52 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
                />
              </div>
            )}

            <p className="mt-4 truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono-tech text-[11px] text-slate-600">
              {qrModalProfile.url}
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              {qrModalProfile.qrDataUrl && (
                <a
                  href={qrModalProfile.qrDataUrl}
                  download={`${qrModalProfile.profile.handle || 'profile'}-qr.png`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1e293b]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download QR
                </a>
              )}
              <button
                type="button"
                onClick={() => handleCopy(`qr-${qrModalProfile.profile.handle}`, qrModalProfile.url)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copiedId === `qr-${qrModalProfile.profile.handle}` ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Profile Confirmation Modal */}
      {pendingDeleteProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete profile"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-200">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0f172a]">
                    Delete Profile?
                  </h3>
                  <p className="text-xs text-slate-500">
                    {pendingDeleteProfile.displayName || pendingDeleteProfile.handle} · @
                    {pendingDeleteProfile.handle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteProfile(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close confirmation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              This permanently removes{' '}
              <span className="font-mono-tech font-semibold text-slate-800">
                @{pendingDeleteProfile.handle}
              </span>{' '}
              from Firestore. Any physical NFC card programmed to this handle will show an unclaimed page until re-created.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteProfile(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteProfile()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
