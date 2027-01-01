import { useEffect, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { ArrowLeft, ArrowRight, Check, Info, Loader2, Monitor, Moon, Plus, Smartphone, Sun, Trash2, Upload, User } from 'lucide-react';
import { THEME_STYLES } from '../data/mockProfiles';
import { SocialLink, SocialPlatform, ThemeId, UserProfile } from '../types';
import {
  CropTarget,
  ImageCropModal,
  getInitials,
  readImageFileForCrop,
} from './ImageCropModal';
import { PhonePreview } from './PhonePreview';
import { AboutPage } from './PublicProfileView';
import { PLATFORM_META, SocialIcon } from './SocialIcon';
import { isReservedHandle, normalizeAccentText } from '../utils/handles';

const THEMES: ThemeId[] = ['minimal', 'midnight'];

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

interface OnboardingWizardProps {
  profile: UserProfile;
  onChange: (updated: UserProfile) => void;
  onComplete: () => Promise<void> | void;
  onOrderCard?: () => Promise<void> | void;
}

const TOTAL_STEPS = 8;

export function OnboardingWizard({
  profile,
  onChange,
  onComplete,
  onOrderCard,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const saved = Number(localStorage.getItem('eazzzy_onboarding_step'));
    return Number.isInteger(saved) && saved >= 0 && saved < TOTAL_STEPS ? saved : 0;
  });
  const [uploadingTarget, setUploadingTarget] = useState<CropTarget | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [pendingCrop, setPendingCrop] = useState<{
    src: string;
    width: number;
    height: number;
    target: CropTarget;
  } | null>(null);
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [handleEditedManually, setHandleEditedManually] = useState(() => Boolean(profile.handle));
  const [availableSuggestions, setAvailableSuggestions] = useState<string[]>([]);
  const [checkingSuggestions, setCheckingSuggestions] = useState(false);
  const [handleError, setHandleError] = useState('');
  const [linksError, setLinksError] = useState('');
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'web'>('mobile');
  const [submitting, setSubmitting] = useState<'publish' | 'order' | null>(null);
  const [submitError, setSubmitError] = useState('');
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    try {
      localStorage.setItem('eazzzy_onboarding_step', String(step));
    } catch {
      // ignore storage quota errors
    }
  }, [step]);

  const duplicateLinkIds = getDuplicateLinkIds(profile.links);

  useEffect(() => {
    if (duplicateLinkIds.size === 0 && linksError) {
      setLinksError('');
    }
  }, [duplicateLinkIds.size, linksError]);

  useEffect(() => {
    const h = (profile.handle || '').trim().toLowerCase();
    if (!h || h.length < 2) {
      setHandleStatus('idle');
      return;
    }
    if (isReservedHandle(h)) {
      setHandleStatus('taken');
      setHandleError(`"@${h}" is reserved. Please pick another handle.`);
      return;
    }
    let cancelled = false;
    setHandleStatus('checking');
    const t = window.setTimeout(async () => {
      try {
        const snap = await getDoc(doc(db, 'profiles', h));
        if (!cancelled) {
          const nextStatus = snap.exists() ? 'taken' : 'available';
          setHandleStatus(nextStatus);
          if (nextStatus === 'available') {
            setHandleError('');
          }
        }
      } catch {
        if (!cancelled) setHandleStatus('idle');
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [profile.handle, handleEditedManually]);

  useEffect(() => {
    const cleanWords = normalizeAccentText(profile.displayName || '')
      .toLowerCase()
      .trim()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);

    if (cleanWords.length === 0) {
      setAvailableSuggestions([]);
      setCheckingSuggestions(false);
      return;
    }

    const joined = cleanWords.join('').slice(0, 24);
    const dashed = cleanWords.join('-').slice(0, 24);
    const underscored = cleanWords.join('_').slice(0, 24);
    const candidates = Array.from(
      new Set([
        joined,
        dashed,
        underscored,
        `${joined.slice(0, 22)}1`,
        `${joined.slice(0, 22)}2`,
        `${joined.slice(0, 21)}24`,
      ])
    ).filter((c) => c.length >= 2 && !isReservedHandle(c));

    let cancelled = false;
    setCheckingSuggestions(true);
    const t = window.setTimeout(async () => {
      try {
        const results = await Promise.all(
          candidates.map(async (candidate) => {
            const snap = await getDoc(doc(db, 'profiles', candidate));
            return { candidate, available: !snap.exists() };
          })
        );
        if (cancelled) return;

        const free = results.filter((r) => r.available).map((r) => r.candidate);
        setAvailableSuggestions(free.slice(0, 4));

        if (!handleEditedManually) {
          const nextHandle = free[0] ?? '';
          if (profileRef.current.handle !== nextHandle) {
            onChange({ ...profileRef.current, handle: nextHandle });
          }
        }
      } catch {
        if (!cancelled) setAvailableSuggestions([]);
      } finally {
        if (!cancelled) setCheckingSuggestions(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [profile.displayName, handleEditedManually]);

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    onChange({ ...profile, [key]: value });
  };

  const finishOnboarding = async (mode: 'publish' | 'order') => {
    setSubmitError('');
    setSubmitting(mode);
    try {
      if (mode === 'order' && onOrderCard) {
        await onOrderCard();
      } else {
        await onComplete();
      }
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save your page. Please try again.'
      );
    } finally {
      setSubmitting(null);
    }
  };

  const next = () => {
    if (step === 0) {
      if (profile.handle.trim().length < 2) {
        setHandleError('Please choose a link handle (at least 2 characters) to continue.');
        return;
      }
      if (handleStatus === 'taken') {
        setHandleError('That link handle is already taken. Please pick an available one.');
        return;
      }
      if (handleStatus === 'checking') {
        setHandleError('Checking handle availability…');
        return;
      }
      setHandleError('');
    }
    if (step === 6 && duplicateLinkIds.size > 0) {
      setLinksError(
        'Two or more links on the same platform share the exact same label. Edit at least one so visitors can tell them apart.'
      );
      return;
    }
    setLinksError('');
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      void finishOnboarding('publish');
    }
  };

  const back = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handlePhotoUpload = async (file: File | undefined, target: CropTarget = 'avatar') => {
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
      onChange({ ...profile, avatarUrl: dataUrl });
    } else {
      onChange({ ...profile, coverUrl: dataUrl, showCover: true });
    }
    setPendingCrop(null);
  };

  const progress = ((step + 1) / TOTAL_STEPS) * 100;

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-start overflow-x-clip bg-white px-4 py-6 sm:justify-center sm:py-12">
      {/* Soft pastel radial glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-sky-200/45 blur-[110px]" />
        <div className="absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-amber-100/60 blur-[110px]" />
      </div>

      <div
        className={`relative z-10 w-full rounded-3xl border border-slate-200/70 bg-white/90 p-6 shadow-[0_24px_60px_rgba(15,23,42,0.06)] backdrop-blur-md sm:p-10 ${step === 7 ? 'max-w-5xl' : 'max-w-xl'
          }`}
      >
        {/* Top bar: Brand + Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span className="flex items-center gap-2 font-bold tracking-tight text-[#0f172a]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0f172a]" />
              eazzzyconnect.
            </span>
            <span className="rounded-full bg-[#f1f5f9] px-3 py-1 text-[11px] font-semibold text-[#0f172a]">
              Step {step + 1} of {TOTAL_STEPS}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#0f172a] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Step Content */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          className="space-y-6"
        >
          {step === 0 && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                What&apos;s your name?
              </h1>
              <p className="mt-2 text-sm text-[#5c6778]">
                This will appear at the top of your personal page.
              </p>
              <input
                type="text"
                value={profile.displayName}
                onChange={(e) => {
                  const name = e.target.value;
                  setHandleError('');
                  onChange({
                    ...profile,
                    displayName: name,
                    handle: !handleEditedManually && !name.trim() ? '' : profile.handle,
                  });
                }}
                placeholder="e.g. Kwame Mensah"
                className="mt-6 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-base text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white focus:ring-2 focus:ring-[#2563eb]/15"
              />
              <div className="mt-5">
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Your link handle
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 focus-within:border-[#2563eb] focus-within:bg-white">
                  <span className="text-xs font-medium text-slate-400 select-none">
                    eazzzyconnect.com/
                  </span>
                  <input
                    type="text"
                    value={profile.handle}
                    onChange={(e) => {
                      setHandleEditedManually(true);
                      setHandleError('');
                      update(
                        'handle',
                        e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '')
                      );
                    }}
                    placeholder="choose-a-handle"
                    className="w-full min-w-0 bg-transparent pl-1 text-base sm:text-sm font-semibold text-[#0f172a] outline-none"
                  />
                  {(handleStatus === 'checking' || (!profile.handle && checkingSuggestions)) && (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" />
                  )}
                  {handleStatus === 'available' && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-600">
                      <Check className="h-3.5 w-3.5" />
                      Available
                    </span>
                  )}
                  {handleStatus === 'taken' && (
                    <span className="shrink-0 text-xs font-semibold text-red-600">
                      Taken
                    </span>
                  )}
                </div>

                {handleError && (
                  <p className="mt-2 text-xs font-medium text-red-600">
                    {handleError}
                  </p>
                )}

                {availableSuggestions.filter((s) => s !== profile.handle).length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Available:</span>
                    {availableSuggestions
                      .filter((s) => s !== profile.handle)
                      .map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setHandleEditedManually(true);
                            setHandleError('');
                            update('handle', s);
                          }}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200 cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                Where are you based?
              </h1>
              <p className="mt-2 text-sm text-[#5c6778]">
                Let visitors know your city or country.
              </p>
              <input
                type="text"
                value={profile.location || ''}
                onChange={(e) => update('location', e.target.value)}
                placeholder="e.g. Accra, Ghana"
                className="mt-6 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-base text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white focus:ring-2 focus:ring-[#2563eb]/15"
              />
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                What do you do?
              </h1>
              <p className="mt-2 text-sm text-[#5c6778]">
                A short one-line headline about your role or craft.
              </p>
              <input
                type="text"
                value={profile.headline || ''}
                onChange={(e) => update('headline', e.target.value)}
                placeholder="e.g. Product Designer and Creator"
                className="mt-6 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-base text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white focus:ring-2 focus:ring-[#2563eb]/15"
              />
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                Add a photo of yourself
              </h1>
              <p className="mt-2 text-sm text-[#5c6778]">
                A clear portrait helps people recognize you right away. JPG, PNG, or WebP up to 10 MB.
              </p>

              {photoError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {photoError}
                </div>
              )}

              <div className="mt-6 space-y-5">
                <div className="flex flex-wrap items-center gap-4">
                  {uploadingTarget === 'avatar' ? (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 ring-2 ring-slate-200">
                      <Loader2 className="h-6 w-6 animate-spin text-[#2563eb]" />
                    </div>
                  ) : profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt="Profile preview"
                      className="h-20 w-20 rounded-2xl object-cover shadow-sm ring-2 ring-slate-100"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-lg font-bold text-slate-500">
                      {getInitials(profile.displayName) || <User className="h-6 w-6" />}
                    </div>
                  )}
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-[#0f172a] hover:bg-slate-100 cursor-pointer">
                    <Upload className="h-4 w-4" />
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
                        onChange({ ...profile, avatarUrl: '' });
                      }}
                      className="rounded-xl px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <p className="mb-2 text-xs font-semibold text-slate-600">
                    Cover Photo <span className="font-normal text-slate-400">(optional · landscape recommended)</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    {uploadingTarget === 'cover' ? (
                      <div className="flex h-14 w-24 items-center justify-center rounded-xl bg-slate-100 ring-1 ring-slate-200">
                        <Loader2 className="h-5 w-5 animate-spin text-[#2563eb]" />
                      </div>
                    ) : (
                      profile.coverUrl && (
                        <img
                          src={profile.coverUrl}
                          alt="Cover preview"
                          className="h-14 w-24 rounded-xl object-cover shadow-sm ring-1 ring-slate-200"
                        />
                      )
                    )}
                    <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-[#0f172a] hover:bg-slate-100 cursor-pointer">
                      <Upload className="h-4 w-4" />
                      {profile.coverUrl ? 'Change Cover' : 'Upload Cover Photo'}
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
                          onChange({ ...profile, coverUrl: '' });
                        }}
                        className="rounded-xl px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                    Choose your theme &amp; layout
                  </h1>
                  <p className="mt-2 text-sm text-[#5c6778]">
                    Pick light or dark mode and how your photo appears at the top of your page.
                  </p>
                </div>

                <div>
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Page Theme
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {THEMES.map((id) => {
                      const t = THEME_STYLES[id];
                      const active = (profile.theme || 'minimal') === id;
                      const isDark = id === 'midnight';
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => update('theme', id)}
                          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${active
                              ? 'border-[#0f172a] bg-[#eef3f8]/60 ring-1 ring-[#0f172a]'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                        >
                          <div
                            className={`mb-2.5 flex h-12 w-full items-center justify-between rounded-xl border px-3 ${t.bg} ${isDark ? 'border-white/10 text-white' : 'border-slate-200 text-[#0f172a]'
                              }`}
                          >
                            {isDark ? (
                              <Moon className="h-4 w-4 text-zinc-300" />
                            ) : (
                              <Sun className="h-4 w-4 text-amber-500" />
                            )}
                            <div className="flex flex-col items-end gap-1">
                              <span
                                className={`h-1.5 w-10 rounded-full ${isDark ? 'bg-white/70' : 'bg-slate-800/70'
                                  }`}
                              />
                              <span
                                className={`h-1.5 w-6 rounded-full ${isDark ? 'bg-white/30' : 'bg-slate-400/50'
                                  }`}
                              />
                            </div>
                          </div>
                          <span className="block text-sm font-semibold text-[#0f172a]">
                            {isDark ? 'Dark' : 'Light'}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {isDark ? 'Sleek dark surface' : 'Clean light paper'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Photo &amp; Text Layout
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: 'small-circle', name: 'Small Circle', desc: 'Compact avatar + name' },
                      { id: 'split', name: 'Compact Split', desc: 'Square photo beside name' },
                      { id: 'large-circle', name: 'Large Circle', desc: 'Centered big avatar' },
                      { id: 'banner', name: 'Full Banner', desc: 'Wide top cover photo' },
                    ].map((opt) => {
                      const active = (profile.photoLayout || 'small-circle') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            update(
                              'photoLayout',
                              opt.id as 'split' | 'large-circle' | 'small-circle' | 'banner'
                            )
                          }
                          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${active
                              ? 'border-[#0f172a] bg-[#eef3f8]/60 ring-1 ring-[#0f172a]'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                        >
                          {/* Mini wireframe preview */}
                          <div className="mb-2.5 flex h-12 w-full items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 px-3">
                            {opt.id === 'split' && (
                              <div className="flex w-full items-center gap-2">
                                <span className="h-7 w-7 shrink-0 rounded-md bg-slate-300" />
                                <div className="flex-1 space-y-1">
                                  <span className="block h-1.5 w-3/4 rounded-full bg-slate-700/70" />
                                  <span className="block h-1.5 w-1/2 rounded-full bg-slate-400/60" />
                                </div>
                              </div>
                            )}
                            {opt.id === 'large-circle' && (
                              <div className="flex flex-col items-center gap-1">
                                <span className="h-6 w-6 rounded-full bg-slate-300" />
                                <span className="h-1.5 w-10 rounded-full bg-slate-700/70" />
                              </div>
                            )}
                            {opt.id === 'small-circle' && (
                              <div className="flex w-full items-center gap-2">
                                <span className="h-5 w-5 shrink-0 rounded-full bg-slate-300" />
                                <div className="flex-1 space-y-1">
                                  <span className="block h-1.5 w-3/4 rounded-full bg-slate-700/70" />
                                  <span className="block h-1.5 w-1/2 rounded-full bg-slate-400/60" />
                                </div>
                              </div>
                            )}
                            {opt.id === 'banner' && (
                              <div className="flex w-full flex-col gap-1.5">
                                <span className="h-5 w-full rounded-md bg-slate-300" />
                                <span className="h-1.5 w-2/3 rounded-full bg-slate-700/70" />
                              </div>
                            )}
                          </div>
                          <span className="block text-sm font-semibold text-[#0f172a]">{opt.name}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">{opt.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                  {(profile.photoLayout || 'small-circle') === 'banner' && !profile.coverUrl && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-xs text-sky-900">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
                      <span>
                        Tip: Upload a landscape cover photo (Step 4 or in Profile Builder) for the sharpest Full Banner look.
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
                          onClick={() => update('showCover', profile.showCover === false)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${
                            profile.showCover !== false ? 'bg-[#0f172a]' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                              profile.showCover !== false ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {submitError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {submitError}
                  </div>
                )}
              </div>

              <div className="lg:sticky lg:top-6 space-y-3">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 sm:p-4">
                  {/* Preview top bar: live URL + Mobile/Web switcher */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate rounded-full border border-slate-200 bg-white px-3 py-1 font-mono-tech text-[11px] text-slate-600">
                      eazzzyconnect.com/{profile.handle || 'you'}
                    </span>
                    <div className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewDevice('mobile')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          previewDevice === 'mobile'
                            ? 'bg-[#0f172a] text-white'
                            : 'text-slate-600 hover:text-[#0f172a]'
                        }`}
                      >
                        <Smartphone className="h-3 w-3" />
                        Mobile
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDevice('web')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          previewDevice === 'web'
                            ? 'bg-[#0f172a] text-white'
                            : 'text-slate-600 hover:text-[#0f172a]'
                        }`}
                      >
                        <Monitor className="h-3 w-3" />
                        Web
                      </button>
                    </div>
                  </div>

                  {previewDevice === 'mobile' ? (
                    <div className="py-2">
                      <PhonePreview profile={profile} compact />
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                      <AboutPage profile={profile} frame previewOnly />
                    </div>
                  )}
                </div>

                {profile.links.some((l) => !l.url?.trim()) && (
                  <p className="text-center text-[11px] text-slate-500">
                    You can add or edit URLs for your social links anytime in the Profile Builder.
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                Tell visitors a little about you
              </h1>
              <p className="mt-2 text-sm text-[#5c6778]">
                Share your story, what you&apos;re working on, or how people can reach you.
              </p>
              <textarea
                rows={4}
                value={profile.bio}
                onChange={(e) => update('bio', e.target.value)}
                placeholder="Hey, I'm..."
                className="mt-6 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-base text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white focus:ring-2 focus:ring-[#2563eb]/15 resize-y"
              />
            </div>
          )}

          {step === 5 && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                Add your main link
              </h1>
              <p className="mt-2 text-sm text-[#5c6778]">
                Where should your primary button send visitors?
              </p>
              <div className="mt-6 space-y-3">
                <input
                  type="text"
                  value={profile.spotlightLabel || ''}
                  onChange={(e) => update('spotlightLabel', e.target.value)}
                  placeholder="Button label (e.g. Visit my portfolio)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-base sm:text-sm text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
                />
                <input
                  type="url"
                  value={profile.spotlightUrl || ''}
                  onChange={(e) => update('spotlightUrl', e.target.value)}
                  placeholder="https://yourwebsite.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-base sm:text-sm text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
                />
              </div>
            </div>
          )}

          {step === 6 && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                Add your social links
              </h1>
              <p className="mt-2 text-sm text-[#5c6778]">
                Connect the platforms you want visitors to find.
              </p>

              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-sky-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <p>
                  You can add <span className="font-semibold">multiple links of the same platform</span>{' '}
                  (like two YouTube channels) and edit each display label so visitors can tell them apart.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {(Object.keys(PLATFORM_META) as SocialPlatform[]).map(
                  (platform) => (
                    <button
                      key={platform}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...profile,
                          links: [
                            ...profile.links,
                            {
                              id: `${platform}-${Date.now()}`,
                              platform,
                              label: PLATFORM_META[platform].label,
                              url: '',
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      {PLATFORM_META[platform].label}
                    </button>
                  )
                )}
              </div>

              {linksError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {linksError}
                </div>
              )}

              {profile.links.length > 0 && (
                <div className="mt-5 space-y-3">
                  {profile.links.map((link) => {
                    const isDuplicate = duplicateLinkIds.has(link.id);
                    return (
                      <div
                        key={link.id}
                        className={`rounded-xl border p-2.5 transition ${isDuplicate
                            ? 'border-amber-300 bg-amber-50/50'
                            : 'border-slate-200/80 bg-white'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                            <SocialIcon platform={link.platform} className="h-4 w-4" />
                          </span>
                          <div className="grid flex-1 gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              value={link.label}
                              onChange={(e) =>
                                onChange({
                                  ...profile,
                                  links: profile.links.map((l) =>
                                    l.id === link.id ? { ...l, label: e.target.value } : l
                                  ),
                                })
                              }
                              placeholder={`Label (e.g. ${PLATFORM_META[link.platform].label} - Work)`}
                              className={`w-full min-w-0 rounded-xl border px-3 py-2 text-xs font-medium text-[#0f172a] outline-none focus:bg-white ${isDuplicate
                                  ? 'border-amber-400 bg-white focus:border-amber-500'
                                  : 'border-slate-200 bg-slate-50/70 focus:border-[#2563eb]'
                                }`}
                            />
                            <input
                              type="url"
                              value={link.url}
                              onChange={(e) =>
                                onChange({
                                  ...profile,
                                  links: profile.links.map((l) =>
                                    l.id === link.id ? { ...l, url: e.target.value } : l
                                  ),
                                })
                              }
                              placeholder={PLATFORM_META[link.platform].placeholder}
                              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...profile,
                                links: profile.links.filter((l) => l.id !== link.id),
                              })
                            }
                            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            aria-label="Remove link"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {isDuplicate && (
                          <p className="mt-1.5 pl-11 text-[11px] font-medium text-amber-800">
                            Duplicate {PLATFORM_META[link.platform].label} label — rename this so visitors can tell them apart.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="sticky bottom-0 z-10 -mx-6 flex items-center justify-between gap-2 border-t border-slate-100 bg-white/95 px-6 pb-2 pt-3 backdrop-blur-sm sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-5">
            <button
              type="button"
              onClick={back}
              disabled={step === 0}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${step === 0
                ? 'invisible'
                : 'text-slate-500 hover:bg-slate-100 hover:text-[#0f172a] cursor-pointer'
                }`}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <div className="flex flex-wrap items-center justify-end gap-3">
              {step === TOTAL_STEPS - 1 && onOrderCard && (
                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={() => void finishOnboarding('order')}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0f172a] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                >
                  {submitting === 'order' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    'Request NFC Card'
                  )}
                </button>
              )}
              <button
                type="submit"
                disabled={submitting !== null}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#0f172a] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white shadow-lg shadow-[#0f172a]/15 transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {step === TOTAL_STEPS - 1
                    ? submitting === 'publish'
                      ? 'Publishing…'
                      : 'Publish My Page'
                    : 'Continue'}
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f172a]">
                  {submitting === 'publish' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {pendingCrop && (
        <ImageCropModal
          imageSrc={pendingCrop.src}
          naturalWidth={pendingCrop.width}
          naturalHeight={pendingCrop.height}
          target={pendingCrop.target}
          onCancel={() => setPendingCrop(null)}
          onConfirm={handleConfirmCrop}
        />
      )}
    </div>
  );
}
