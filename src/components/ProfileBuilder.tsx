import { useEffect, useState } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import QRCode from 'qrcode';
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronRight, Copy, CreditCard, Download, Eye, Layout, Link2, Pencil, Plus, QrCode, Save, Share2, Trash2, Upload, User } from 'lucide-react';
import { NFC_PRODUCTS, THEME_STYLES } from '../data/mockProfiles';
import { CardOrder, SocialLink, SocialPlatform, ThemeId, UserProfile } from '../types';
import { PhonePreview } from './PhonePreview';
import { AboutPage } from './PublicProfileView';
import { PLATFORM_META, SocialIcon } from './SocialIcon';

interface ProfileBuilderProps {
  profile: UserProfile;
  onChange: (updated: UserProfile) => void;
  onSave: () => Promise<void> | void;
  onSimulateTap: () => void;
  onRequestCard: (order: Omit<CardOrder, 'id' | 'status' | 'createdAt'>) => void;
  onRequireAuth: () => void;
  user: { id: string; email: string; displayName: string } | null;
}

const PLATFORMS = Object.keys(PLATFORM_META) as SocialPlatform[];
const THEMES: ThemeId[] = ['minimal', 'midnight'];

export function ProfileBuilder({
  profile,
  onChange,
  onSave,
  onSimulateTap,
  onRequestCard,
  onRequireAuth,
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
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [suggestedHandles, setSuggestedHandles] = useState<string[]>([]);

  useEffect(() => {
    const raw = (profile.displayName || '').trim().toLowerCase();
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
    ).filter((c) => c.length >= 2 && c !== profile.handle);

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
  const [activeSection, setActiveSection] = useState<'profile' | 'links' | 'theme' | 'share' | 'order' | null>(null);
  const [selectedCardId, setSelectedCardId] = useState(NFC_PRODUCTS[0].id);
  const [shippingName, setShippingName] = useState(user?.displayName || profile.displayName);
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [orderSubmitted, setOrderSubmitted] = useState(false);

  const nfcUrl = `${
    typeof window !== 'undefined' ? window.location.origin : 'https://one-tap-9d82b.web.app'
  }/?u=${profile.handle || 'username'}`;

  useEffect(() => {
    QRCode.toDataURL(nfcUrl, { width: 220, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [nfcUrl]);

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(nfcUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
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

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const product = NFC_PRODUCTS.find((p) => p.id === selectedCardId) ?? NFC_PRODUCTS[0];
    onRequestCard({
      handle: profile.handle || 'username',
      displayName: profile.displayName,
      profileUrl: nfcUrl,
      cardId: product.id,
      cardName: `${product.name} (${product.price})`,
      shippingName: shippingName.trim(),
      phone: phone.trim(),
      shippingAddress: shippingAddress.trim(),
    });
    setOrderSubmitted(true);
    setPhone('');
    setShippingAddress('');
    setTimeout(() => setOrderSubmitted(false), 4000);
  };

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    onChange({ ...profile, [key]: value });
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
            <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-tight text-[#0f172a]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0f172a]" />
              eazzzyconnect.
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
        </div>

      {/* Mobile Edit / Preview Switcher */}
      <div className="mb-6 grid grid-cols-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('edit')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
            mobileTab === 'edit'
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
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
            mobileTab === 'preview'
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
          className={`space-y-4 lg:order-1 ${
            mobileTab === 'preview' ? 'hidden lg:block' : 'block'
          } ${
            activeSection === null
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
                    desc: 'Change your layout or photo.',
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
                    title: 'Order Card',
                    desc: 'Request a physical NFC card.',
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

            {/* Email Signature Generator */}
            <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#000000]">Email Signature</p>
                  <p className="text-[11px] text-[#525252]">
                    Copy and paste into Gmail or Outlook.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const sig = `${profile.displayName || 'Your Name'}${
                      profile.headline ? ` · ${profile.headline}` : ''
                    }\n${nfcUrl}`;
                    navigator.clipboard?.writeText(sig);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 text-xs font-medium text-[#000000] hover:bg-[#F5F5F5] cursor-pointer"
                >
                  Copy Signature
                </button>
              </div>
              <div className="rounded-lg border border-[#E5E5E5] bg-white p-3 font-mono-tech text-[11px] text-[#525252] leading-relaxed">
                <p className="font-semibold text-[#000000]">
                  {profile.displayName || 'Your Name'}
                  {profile.headline ? ` · ${profile.headline}` : ''}
                </p>
                <p className="text-[#60A5FA] truncate">{nfcUrl}</p>
              </div>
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

          {/* Profile Details */}
          {activeSection === 'profile' && (
          <>
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-7 space-y-5">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#0f172a]">Profile Details</h2>

            {/* Profile Photo Upload */}
            <div className="flex items-center gap-4">
              <img
                src={
                  profile.avatarUrl ||
                  '/kwame-avatar.jpg'
                }
                alt={profile.displayName}
                className="h-16 w-16 shrink-0 rounded-full object-cover border border-[#E5E5E5]"
              />
              <div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#000000] transition hover:bg-[#F5F5F5] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result !== 'string') return;
                        const img = new Image();
                        img.onload = () => {
                          const size = 320;
                          const canvas = document.createElement('canvas');
                          canvas.width = size;
                          canvas.height = size;
                          const ctx = canvas.getContext('2d');
                          if (!ctx) return;
                          const min = Math.min(img.width, img.height);
                          const sx = (img.width - min) / 2;
                          const sy = (img.height - min) / 2;
                          ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
                          updateField('avatarUrl', canvas.toDataURL('image/jpeg', 0.8));
                        };
                        img.src = reader.result;
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                <p className="mt-1 text-[11px] text-[#525252]">JPG, PNG or WebP</p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                Page photo
              </label>
              <div className="flex items-center gap-4">
                <div className="h-16 w-28 overflow-hidden rounded-lg bg-[#3d6fbf]">
                  {(profile.coverUrl || profile.avatarUrl) && (
                    <img
                      src={profile.coverUrl || profile.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#000000] transition hover:bg-[#F5F5F5] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload cover
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result !== 'string') return;
                        const img = new Image();
                        img.onload = () => {
                          const max = 1400;
                          const scale = Math.min(1, max / img.width);
                          const canvas = document.createElement('canvas');
                          canvas.width = Math.round(img.width * scale);
                          canvas.height = Math.round(img.height * scale);
                          const ctx = canvas.getContext('2d');
                          if (!ctx) return;
                          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                          updateField('coverUrl', canvas.toDataURL('image/jpeg', 0.82));
                        };
                        img.src = reader.result;
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
              <p className="mt-1 text-[11px] text-[#525252]">
                This is the large photo on the left of your page.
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
                <label className="mb-1.5 block text-xs font-medium text-[#525252]">
                  Handle (eazzzyconnect.io/...)
                </label>
                <input
                  type="text"
                  value={profile.handle}
                  onChange={(e) =>
                    updateField('handle', e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''))
                  }
                  className="w-full min-w-0 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#000000] outline-none focus:border-[#000000]"
                />
                {suggestedHandles.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#525252]">Available:</span>
                    {suggestedHandles.map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => updateField('handle', h)}
                        className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono-tech text-[11px] font-medium text-blue-600 transition hover:bg-blue-100 cursor-pointer"
                      >
                        {h}
                      </button>
                    ))}
                  </div>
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

          {/* Photo & Text Layout Picker */}
          {activeSection === 'theme' && (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-7">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-[#0f172a] mb-1">
                  Photo &amp; Text Layout
                </h2>
                <p className="text-xs text-slate-500 mb-5">
                  Choose how your photo and name appear at the top of your page.
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  {[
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
                      id: 'small-circle',
                      name: 'Small Circle',
                      desc: 'Compact circular avatar beside your name.',
                    },
                    {
                      id: 'banner',
                      name: 'Full Banner',
                      desc: 'Wide cover photo at the top above your bio.',
                    },
                  ].map((opt) => {
                    const active = (profile.photoLayout || 'split') === opt.id;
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
                        className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                          active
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
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <AboutPage profile={profile} frame />
              </div>
            </div>

            {selectedCardId === 'custom-logo' && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                <label className="block text-xs font-semibold text-[#0f172a] mb-2">
                  Upload Logo Image (PNG, JPG, SVG, or WebP)
                </label>
                <div className="flex items-center gap-4">
                  {cardLogoUrl && (
                    <img
                      src={cardLogoUrl}
                      alt="Card Logo"
                      className="h-12 w-12 rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] shadow-sm hover:bg-slate-50 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {cardLogoUrl ? 'Change Logo' : 'Choose Logo File'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setCardLogoUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
            )}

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

            <div className="space-y-3">
              {profile.links.map((link, idx) => (
                <div
                  key={link.id}
                  className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-3.5 space-y-2.5"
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
                        {link.clicks ?? 0} clicks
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
                      onChange={(e) => updateLink(link.id, { label: e.target.value })}
                      placeholder="Button label"
                      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0f172a] outline-none focus:border-[#0f172a]"
                    />
                    <input
                      type="url"
                      value={link.url}
                      onChange={(e) => updateLink(link.id, { url: e.target.value })}
                      placeholder={PLATFORM_META[link.platform].placeholder}
                      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-[#0f172a]"
                    />
                  </div>
                </div>
              ))}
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

          {/* Request Physical NFC Card */}
          {activeSection === 'order' && (
          <form
            onSubmit={handleOrderSubmit}
            className="rounded-2xl border border-[#E5E5E5] bg-white p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#60A5FA]/10 text-[#60A5FA]">
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#000000]">
                  Order NFC Card or Tag (Pay on Delivery)
                </h2>
                <p className="text-xs text-[#525252]">
                  Get your logo printed on a card or tag. No payment needed now—our team will reach out and you pay after delivery.
                </p>
              </div>
            </div>

            {orderSubmitted && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                Order enquiry sent! We&apos;ll reach out to confirm your card/tag and logo—you pay on delivery.
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              {NFC_PRODUCTS.map((p) => {
                const active = selectedCardId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedCardId(p.id)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#000000] bg-[#FAFAFA]'
                        : 'border-[#E5E5E5] bg-white hover:border-[#D4D4D4]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#000000]">{p.name}</p>
                  </button>
                );
              })}
            </div>

            {selectedCardId === 'custom-logo' && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                <label className="block text-xs font-semibold text-[#0f172a] mb-2">
                  Upload Logo Image (PNG, JPG, SVG, or WebP)
                </label>
                <div className="flex items-center gap-4">
                  {cardLogoUrl && (
                    <img
                      src={cardLogoUrl}
                      alt="Card Logo"
                      className="h-12 w-12 rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] shadow-sm hover:bg-slate-50 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {cardLogoUrl ? 'Change Logo' : 'Choose Logo File'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setCardLogoUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
            )}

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

            <button
              type="submit"
              className="w-full rounded-xl bg-[#000000] py-3 text-sm font-medium text-[#FAFAFA] transition hover:bg-[#262626] cursor-pointer"
            >
              Send Order Enquiry
            </button>
          </form>
          )}

          {/* Save Profile */}
          {activeSection === 'order' && (
          <>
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
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#60A5FA] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3B82F6] disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                'Saving…'
              ) : saved ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save Profile
                </>
              )}
            </button>
          </div>
          </>
          )}
        </div>

        {/* Right: Live Page Preview (visible on desktop when menu is open, or on mobile when Preview tab is active) */}
        {(activeSection === null || mobileTab === 'preview') && (
          <div
            className={`lg:order-2 lg:col-span-8 ${
              mobileTab === 'edit' ? 'hidden lg:block' : 'block'
            }`}
          >
          <div className="lg:sticky lg:top-24 rounded-3xl border border-slate-200/80 bg-[#eef3f8]/70 p-4 sm:p-5 flex flex-col items-center">
            <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[10px] tracking-widest uppercase text-slate-500">
                  Live Preview
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/?u=${profile.handle || 'kwamemensah'}`;
                    navigator.clipboard?.writeText(url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  Copy link ({profile.handle || 'you'})
                </button>
              </div>
            </div>

            <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <AboutPage profile={profile} frame />
            </div>
          </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
