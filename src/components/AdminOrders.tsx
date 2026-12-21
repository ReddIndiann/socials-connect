import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  LogOut,
  Package,
  Plus,
  Save,
  Settings,
  Trash2,
  Truck,
  Upload,
  UserPlus,
  Users,
  Wifi,
} from 'lucide-react';
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { DEFAULT_PROFILE, THEME_STYLES } from '../data/mockProfiles';
import {
  CardOrder,
  OrderStatus,
  SocialLink,
  SocialPlatform,
  ThemeId,
  UserProfile,
} from '../types';
import { PhonePreview } from './PhonePreview';
import { AboutPage } from './PublicProfileView';
import { PLATFORM_META } from './SocialIcon';

interface AdminOrdersProps {
  orders: CardOrder[];
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  onBackToSite: () => void;
  onLogout: () => void;
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  programmed: 'bg-blue-50 text-blue-800 border-blue-200',
  shipped: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export function AdminOrders({
  orders,
  onUpdateStatus,
  onBackToSite,
  onLogout,
}: AdminOrdersProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tab, setTab] = useState<'orders' | 'users' | 'create' | 'settings'>('orders');
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');

  useEffect(() => {
    if (tab !== 'users') return;
    setLoadingProfiles(true);
    setProfilesError('');
    getDocs(collection(db, 'profiles'))
      .then((snap) => {
        setAllProfiles(snap.docs.map((d) => d.data() as UserProfile));
      })
      .catch((err: unknown) => {
        setProfilesError(err instanceof Error ? err.message : 'Failed to load profiles.');
      })
      .finally(() => setLoadingProfiles(false));
  }, [tab]);
  const [baseUrl, setBaseUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : 'https://one-tap-9d82b.web.app'
  );
  const [defaultTheme, setDefaultTheme] = useState<ThemeId>('minimal');
  const [customHex, setCustomHex] = useState('#021849');
  const [customColors, setCustomColors] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('eazzzy_custom_colors');
      return saved ? JSON.parse(saved) : ['#021849', '#60A5FA', '#000000', '#FAFAFA', '#6366F1', '#EC4899', '#F59E0B', '#0EA5E9'];
    } catch {
      return ['#021849', '#60A5FA', '#000000', '#FAFAFA', '#6366F1', '#EC4899', '#F59E0B', '#0EA5E9'];
    }
  });

  const handleAddColor = (hex: string) => {
    const normalized = hex.trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/i.test(normalized) || customColors.includes(normalized)) return;
    const next = [...customColors, normalized];
    setCustomColors(next);
    localStorage.setItem('eazzzy_custom_colors', JSON.stringify(next));
  };

  const handleRemoveColor = (hex: string) => {
    const next = customColors.filter((c) => c !== hex);
    setCustomColors(next);
    localStorage.setItem('eazzzy_custom_colors', JSON.stringify(next));
  };
  const [configSaved, setConfigSaved] = useState(false);
  const [draft, setDraft] = useState<UserProfile>({
    ...DEFAULT_PROFILE,
    handle: '',
    displayName: '',
    phone: '',
    location: '',
    bio: '',
    links: [{ id: '1', platform: 'instagram', label: 'Instagram', url: 'https://instagram.com/' }],
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedUrl, setSavedUrl] = useState('');
  const [saveError, setSaveError] = useState('');

  const handleCopy = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveManualProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const handle = draft.handle.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (!handle) {
      setSaveError('Handle is required.');
      return;
    }
    setSaveError('');
    setSavingProfile(true);
    try {
      await setDoc(doc(db, 'profiles', handle), { ...draft, handle });
      setSavedUrl(`${window.location.origin}/?u=${handle}`);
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

  return (
    <div className="min-h-screen bg-[#eef3f8] flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-white flex flex-col justify-between">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between lg:justify-start gap-3 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f172a] text-white font-mono-tech text-xs font-bold">
                EC
              </span>
              <div>
                <p className="font-display text-sm font-bold text-[#0f172a]">eazzzyconnect</p>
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
              onClick={() => setTab('orders')}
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
                Configure your NFC card URLs, default profile theme, and Firebase project.
              </p>
            </div>

            <div className="rounded-2xl border border-[#D6E0EE] bg-white p-5 sm:p-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                  NFC Base URL
                </label>
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 font-mono-tech text-xs text-[#021849] outline-none focus:border-[#021849]"
                />
                <p className="mt-1 text-[11px] text-[#4A5D7A]">
                  Cards will be programmed as <span className="font-mono-tech">{baseUrl}/?u=handle</span>
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#4A5D7A]">
                  Default Page Theme
                </label>
                <select
                  value={defaultTheme}
                  onChange={(e) => setDefaultTheme(e.target.value as ThemeId)}
                  className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none"
                >
                  {(['minimal', 'midnight'] as ThemeId[]).map((id) => (
                    <option key={id} value={id}>
                      {id === 'minimal' ? 'Light (White)' : 'Dark'}
                    </option>
                  ))}
                </select>

                {/* Preset Colors & Hex Color Picker */}
                <div className="mt-3 space-y-2.5">
                  <span className="block text-[11px] font-medium text-[#4A5D7A]">
                    Page Theme Colors (click to select, × to remove)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {customColors.map((hex) => (
                      <div key={hex} className="group relative">
                        <button
                          type="button"
                          onClick={() => setCustomHex(hex)}
                          title={hex}
                          className={`h-7 w-7 rounded-lg border transition cursor-pointer ${customHex.toLowerCase() === hex.toLowerCase()
                            ? 'ring-2 ring-[#021849] ring-offset-1 border-[#021849]'
                            : 'border-[#CBD7E8]'
                            }`}
                          style={{ backgroundColor: hex }}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveColor(hex)}
                          title={`Remove ${hex}`}
                          className="absolute -top-1.5 -right-1.5 hidden h-4 w-4 items-center justify-center rounded-full bg-black text-[10px] font-bold text-white group-hover:flex cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-lg border border-[#CBD7E8] bg-[#F4F7FB] px-2.5 py-1.5">
                      <input
                        type="color"
                        value={customHex}
                        onChange={(e) => setCustomHex(e.target.value)}
                        aria-label="Pick hex color"
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={customHex}
                        onChange={(e) => setCustomHex(e.target.value)}
                        maxLength={7}
                        placeholder="#021849"
                        className="w-full bg-transparent font-mono-tech text-xs text-[#021849] outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddColor(customHex)}
                      className="rounded-lg bg-[#021849] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#072466] cursor-pointer"
                    >
                      Add Color
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#D6E0EE] bg-[#F4F7FB] p-3.5 text-xs text-[#4A5D7A] space-y-1">
                <p className="font-semibold text-[#021849]">Firebase Project</p>
                <p className="font-mono-tech text-[11px]">Project ID: one-tap-9d82b</p>
                <p className="font-mono-tech text-[11px]">Admin: a@gmail.com</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfigSaved(true);
                  setTimeout(() => setConfigSaved(false), 2000);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#60A5FA] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3B82F6] cursor-pointer"
              >
                {configSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                {configSaved ? 'Config Saved' : 'Save Config'}
              </button>
            </div>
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
                  const url = `${baseUrl}/?u=${p.handle}`;
                  return (
                    <div
                      key={p.handle}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#D6E0EE] bg-white p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={
                            p.avatarUrl ||
                            '/kwame-avatar.jpg'
                          }
                          alt={p.displayName}
                          className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#D6E0EE]"
                        />
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#021849] truncate">
                            {p.displayName || p.handle}
                          </p>
                          <p className="font-mono-tech text-[11px] text-[#4A5D7A] truncate">
                            @{p.handle} · {p.nfcTaps ?? 0} taps · {p.links?.length ?? 0} links
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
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
              <h2 className="font-display text-lg font-bold text-[#021849]">
                Create / Update User Profile
              </h2>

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
                  <img
                    src={
                      draft.avatarUrl ||
                      '/kwame-avatar.jpg'
                    }
                    alt={draft.displayName || 'User'}
                    className="h-14 w-14 shrink-0 rounded-full object-cover border border-[#D6E0EE]"
                  />
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer">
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
                            setDraft((prev) => ({
                              ...prev,
                              avatarUrl: canvas.toDataURL('image/jpeg', 0.8),
                            }));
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
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result !== 'string') return;
                          setDraft((prev) => ({
                            ...prev,
                            coverUrl: reader.result as string,
                          }));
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
                      const prevSlug = draft.displayName
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '')
                        .slice(0, 24);
                      const nextSlug = name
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
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#4A5D7A]">Page Theme</label>
                <select
                  value={draft.theme}
                  onChange={(e) => setDraft({ ...draft, theme: e.target.value as ThemeId })}
                  className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#021849] outline-none"
                >
                  {(['minimal', 'midnight'] as ThemeId[]).map((id) => (
                    <option key={id} value={id}>
                      {id === 'minimal' ? 'Light (White)' : 'Dark'}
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

            {/* Right: Live Preview */}
            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-24 rounded-3xl border border-[#D6E0EE] bg-[#EAF0F8]/60 p-5 sm:p-6 flex flex-col items-center">
                <span className="mb-4 font-mono-tech text-[10px] tracking-widest uppercase text-[#4A5D7A]">
                  Customer Preview
                </span>
                <div className="w-full overflow-hidden rounded-2xl border border-[#D6E0EE] shadow-sm">
                  <AboutPage profile={draft} frame />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 max-w-md">
              <div className="rounded-xl border border-[#D6E0EE] bg-white p-3.5">
                <p className="font-display text-xl font-bold text-[#021849]">{pendingCount}</p>
                <p className="text-xs text-[#4A5D7A]">Pending</p>
              </div>
              <div className="rounded-xl border border-[#D6E0EE] bg-white p-3.5">
                <p className="font-display text-xl font-bold text-[#021849]">{programmedCount}</p>
                <p className="text-xs text-[#4A5D7A]">Programmed</p>
              </div>
              <div className="rounded-xl border border-[#D6E0EE] bg-white p-3.5">
                <p className="font-display text-xl font-bold text-[#021849]">{shippedCount}</p>
                <p className="text-xs text-[#4A5D7A]">Shipped</p>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-2xl border border-[#D6E0EE] bg-white p-10 text-center">
                <Package className="mx-auto h-8 w-8 text-[#4A5D7A]" />
                <p className="mt-3 font-display text-base font-bold text-[#021849]">
                  No card requests yet
                </p>
                <p className="mt-1 text-xs text-[#4A5D7A]">
                  When users request an NFC card from the Profile Builder, their orders will appear
                  here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[#D6E0EE] bg-white p-4 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-base font-bold text-[#021849]">
                            {order.shippingName}
                          </h2>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_STYLE[order.status]
                              }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#4A5D7A]">
                          {order.cardName} · @{order.handle} · {order.createdAt}
                        </p>
                      </div>

                      <select
                        value={order.status}
                        onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderStatus)}
                        className="rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3 py-2 text-xs font-medium text-[#021849] outline-none"
                      >
                        <option value="pending">Pending</option>
                        <option value="programmed">Programmed</option>
                        <option value="shipped">Shipped</option>
                      </select>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-[#D6E0EE] bg-[#F4F7FB] p-3">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Wifi className="h-4 w-4 shrink-0 rotate-90 text-[#60A5FA]" />
                        <span className="truncate font-mono-tech text-xs text-[#021849]">
                          {order.profileUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(order.id, order.profileUrl)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#021849] px-3 py-1.5 text-xs font-medium text-[#F4F7FB] hover:bg-[#072466] cursor-pointer"
                      >
                        {copiedId === order.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy NFC Link
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-[#4A5D7A]">
                      <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4A5D7A]" />
                      <span>
                        {order.shippingAddress} · Phone: {order.phone}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
