import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { SocialPlatform, UserProfile } from '../types';
import { AboutPage } from './PublicProfileView';
import { PLATFORM_META, SocialIcon } from './SocialIcon';

interface OnboardingWizardProps {
  profile: UserProfile;
  onChange: (updated: UserProfile) => void;
  onComplete: () => void;
  onOrderCard?: () => void;
}

const TOTAL_STEPS = 8;

export function OnboardingWizard({
  profile,
  onChange,
  onComplete,
  onOrderCard,
}: OnboardingWizardProps) {
  const [step, setStep] = useState(0);
  const [hasUploadedPhoto, setHasUploadedPhoto] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  useEffect(() => {
    const h = (profile.handle || '').trim().toLowerCase();
    if (!h || h.length < 2) {
      setHandleStatus('idle');
      return;
    }
    let cancelled = false;
    setHandleStatus('checking');
    const t = window.setTimeout(async () => {
      try {
        const snap = await getDoc(doc(db, 'profiles', h));
        if (!cancelled) {
          setHandleStatus(snap.exists() ? 'taken' : 'available');
        }
      } catch {
        if (!cancelled) setHandleStatus('idle');
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [profile.handle]);

  const cleanWords = (profile.displayName || '')
    .toLowerCase()
    .trim()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const handleSuggestions =
    cleanWords.length > 0
      ? Array.from(
        new Set([
          cleanWords.join(''),
          cleanWords.join('-'),
          cleanWords.join('_'),
          `${cleanWords.join('')}1`,
        ])
      ).slice(0, 4)
      : [];

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    onChange({ ...profile, [key]: value });
  };

  const next = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      onComplete();
    }
  };

  const back = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handlePhotoUpload = (file: File | undefined, target: 'avatar' | 'cover' = 'avatar') => {
    if (!file) return;
    setIsUploadingPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'avatar') {
          setHasUploadedPhoto(true);
          onChange({
            ...profile,
            avatarUrl: reader.result,
          });
        } else {
          onChange({ ...profile, coverUrl: reader.result });
        }
      }
      setIsUploadingPhoto(false);
    };
    reader.onerror = () => setIsUploadingPhoto(false);
    reader.readAsDataURL(file);
  };

  const progress = ((step + 1) / TOTAL_STEPS) * 100;

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-start overflow-hidden bg-white px-4 py-6 sm:justify-center sm:py-12">
      {/* Soft pastel radial glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-sky-200/45 blur-[110px]" />
        <div className="absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-amber-100/60 blur-[110px]" />
      </div>

      <div
        className={`relative z-10 w-full rounded-3xl border border-slate-200/70 bg-white/90 p-6 shadow-[0_24px_60px_rgba(15,23,42,0.06)] backdrop-blur-md sm:p-10 ${
          step === 7 ? 'max-w-5xl' : 'max-w-xl'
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
                  const slug = name
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '')
                    .slice(0, 24);
                  onChange({
                    ...profile,
                    displayName: name,
                    handle: slug || profile.handle,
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
                    eazzzyconnect.io/
                  </span>
                  <input
                    type="text"
                    value={profile.handle}
                    onChange={(e) =>
                      update(
                        'handle',
                        e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '')
                      )
                    }
                    placeholder="yourname"
                    className="w-full min-w-0 bg-transparent pl-1 text-base sm:text-sm font-semibold text-[#0f172a] outline-none"
                  />
                  {handleStatus === 'checking' && (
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

                {handleSuggestions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Suggestions:</span>
                    {handleSuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => update('handle', s)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${profile.handle === s
                          ? 'bg-[#0f172a] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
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
                A clear portrait helps people recognize you right away.
              </p>
              <div className="mt-6 space-y-5">
                <div className="flex items-center gap-5">
                  {isUploadingPhoto ? (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 ring-2 ring-slate-200">
                      <Loader2 className="h-6 w-6 animate-spin text-[#2563eb]" />
                    </div>
                  ) : (
                    hasUploadedPhoto &&
                    profile.avatarUrl && (
                      <img
                        src={profile.avatarUrl}
                        alt="Profile preview"
                        className="h-20 w-20 rounded-2xl object-cover shadow-sm ring-2 ring-slate-100"
                      />
                    )
                  )}
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-[#0f172a] hover:bg-slate-100 cursor-pointer">
                    <Upload className="h-4 w-4" />
                    {hasUploadedPhoto ? 'Change Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'avatar')}
                    />
                  </label>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <p className="mb-2 text-xs font-semibold text-slate-600">
                    Cover Photo <span className="font-normal text-slate-400">(optional)</span>
                  </p>
                  <div className="flex items-center gap-4">
                    {profile.coverUrl && (
                      <img
                        src={profile.coverUrl}
                        alt="Cover preview"
                        className="h-14 w-24 rounded-xl object-cover shadow-sm ring-1 ring-slate-200"
                      />
                    )}
                    <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-[#0f172a] hover:bg-slate-100 cursor-pointer">
                      <Upload className="h-4 w-4" />
                      {profile.coverUrl ? 'Change Cover' : 'Upload Cover Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'cover')}
                      />
                    </label>
                    {profile.coverUrl && (
                      <button
                        type="button"
                        onClick={() => onChange({ ...profile, coverUrl: '' })}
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
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">
                  Choose your page layout
                </h1>
                <p className="mt-2 text-sm text-[#5c6778]">
                  Pick how your photo and name appear at the top of your page.
                </p>
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  {[
                    { id: 'split', name: 'Compact Split', desc: 'Small rounded-square photo beside your name.' },
                    { id: 'large-circle', name: 'Large Circle', desc: 'Centered large circular avatar above your name.' },
                    { id: 'small-circle', name: 'Small Circle', desc: 'Compact circular avatar beside your name.' },
                    { id: 'banner', name: 'Full Banner', desc: 'Wide cover photo at the top above your bio.' },
                  ].map((opt) => {
                    const active = (profile.photoLayout || 'split') === opt.id;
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
                        className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                          active
                            ? 'border-[#0f172a] bg-[#eef3f8]/60 ring-1 ring-[#0f172a]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span className="block text-sm font-semibold text-[#0f172a]">{opt.name}</span>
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

              {profile.links.length > 0 && (
                <div className="mt-4 max-h-52 space-y-2.5 overflow-y-auto pr-1">
                  {profile.links.map((link) => (
                    <div key={link.id} className="flex items-center gap-2">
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
                          placeholder="Label (e.g. My Portfolio)"
                          className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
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
                  ))}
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

            <div className="flex items-center gap-3">
              {step === TOTAL_STEPS - 1 && onOrderCard && (
                <button
                  type="button"
                  onClick={onOrderCard}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
                >
                  Request NFC Card
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#0f172a] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white shadow-lg shadow-[#0f172a]/15 transition hover:bg-[#1e293b] cursor-pointer"
              >
                <span>{step === TOTAL_STEPS - 1 ? 'Build My Page' : 'Continue'}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f172a]">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
