import { useState } from 'react';
import { doc, increment, setDoc, updateDoc } from 'firebase/firestore';
import { ArrowLeft, ArrowUpRight, Check, ExternalLink, PauseCircle, Send, User, UserPlus, Wifi, X } from 'lucide-react';
import { db } from '../firebase';
import { THEME_STYLES, isDarkTheme } from '../data/mockProfiles';
import { SocialPlatform, UserProfile, VisitorContact } from '../types';
import { BrandLogo } from './BrandLogo';
import { getInitials } from './ImageCropModal';
import { SocialIcon } from './SocialIcon';

interface PublicProfileViewProps {
  profile: UserProfile;
  nfcBaseUrl?: string;
  standalone?: boolean;
  backLabel?: string;
  onBackToBuilder: () => void;
}

const HANDLE_URL_PREFIX: Partial<Record<SocialPlatform, string>> = {
  instagram: 'https://instagram.com/',
  tiktok: 'https://tiktok.com/@',
  x: 'https://x.com/',
  youtube: 'https://youtube.com/@',
  snapchat: 'https://snapchat.com/add/',
  telegram: 'https://t.me/',
  github: 'https://github.com/',
  behance: 'https://behance.net/',
  dribbble: 'https://dribbble.com/',
  linkedin: 'https://linkedin.com/in/',
  facebook: 'https://facebook.com/',
};

export function normalizeLinkHref(platform: SocialPlatform | 'spotlight', rawUrl?: string): string {
  const value = (rawUrl || '').trim();
  if (!value) return '';

  if (platform === 'email') {
    return value.toLowerCase().startsWith('mailto:') ? value : `mailto:${value}`;
  }
  if (platform === 'phone') {
    return value.toLowerCase().startsWith('tel:')
      ? value
      : `tel:${value.replace(/[^\d+]/g, '') || value}`;
  }
  if (platform === 'whatsapp') {
    if (/^https?:\/\//i.test(value)) return value;
    const digits = value.replace(/[^\d]/g, '');
    if (digits.length >= 7) return `https://wa.me/${digits}`;
    return `https://${value}`;
  }

  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;

  // Auto-expand "@username" (or plain username without dots/slashes) for supported social platforms
  if (platform !== 'spotlight') {
    const prefix = HANDLE_URL_PREFIX[platform];
    if (prefix && (value.startsWith('@') || (!value.includes('.') && !value.includes('/')))) {
      const cleanHandle = value.replace(/^@+/, '').replace(/\s+/g, '');
      if (cleanHandle) return `${prefix}${cleanHandle}`;
    }
  }

  return `https://${value.replace(/\s+/g, '')}`;
}

function escapeVCard(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function saveContact(profile: UserProfile, nfcBaseUrl?: string) {
  const base = (nfcBaseUrl || 'https://eazzzyconnect.com').replace(/\/+$/, '');
  const displayName = (profile.displayName || 'eazzzyconnect User').trim();
  const nameParts = displayName.split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || displayName;
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';

  // Combine dedicated phone fields + any phone social links
  const linkPhones = profile.links
    .filter((l) => l.platform === 'phone' && l.url?.trim())
    .map((l) => l.url.replace(/^tel:/i, '').trim());

  const phoneSet = new Set<string>(
    [
      ...(profile.phones && profile.phones.length > 0
        ? profile.phones
        : profile.phone
          ? [profile.phone]
          : []),
      ...linkPhones,
    ]
      .map((p) => p.trim())
      .filter(Boolean)
  );

  // Combine dedicated email + any email social links
  const linkEmails = profile.links
    .filter((l) => l.platform === 'email' && l.url?.trim())
    .map((l) => l.url.replace(/^mailto:/i, '').trim());

  const emailSet = new Set<string>(
    [profile.email || '', ...linkEmails].map((e) => e.trim()).filter(Boolean)
  );

  // Embed base64 JPEG photo if available
  const avatarMatch = profile.avatarUrl?.match(/^data:image\/(jpeg|jpg|png);base64,(.+)$/i);
  const photoLine = avatarMatch
    ? `PHOTO;ENCODING=b;TYPE=${avatarMatch[1].toUpperCase() === 'PNG' ? 'PNG' : 'JPEG'}:${avatarMatch[2]}`
    : '';

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`,
    `FN:${escapeVCard(displayName)}`,
    profile.headline ? `TITLE:${escapeVCard(profile.headline.trim())}` : '',
    profile.location ? `ADR;TYPE=WORK:;;;${escapeVCard(profile.location.trim())};;;` : '',
    ...Array.from(emailSet).map((e) => `EMAIL;TYPE=INTERNET:${e}`),
    ...Array.from(phoneSet).map((p) => `TEL;TYPE=CELL:${p}`),
    photoLine,
    profile.bio ? `NOTE:${escapeVCard(profile.bio.trim())}` : '',
    profile.handle ? `URL:${base}/?u=${profile.handle}` : '',
    profile.spotlightUrl
      ? `URL:${normalizeLinkHref('spotlight', profile.spotlightUrl)}`
      : '',
    'END:VCARD',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${profile.handle || 'contact'}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AboutPage({
  profile,
  nfcBaseUrl,
  frame = false,
  previewOnly = false,
}: {
  profile: UserProfile;
  nfcBaseUrl?: string;
  frame?: boolean;
  previewOnly?: boolean;
}) {
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [visitorNote, setVisitorNote] = useState('');
  const [sendingContact, setSendingContact] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState('');

  const showCoverBanner = profile.showCover !== false;
  const cover = showCoverBanner ? profile.coverUrl : undefined;
  const avatar = profile.avatarUrl || cover;
  const layout = profile.photoLayout || 'small-circle';
  const paragraphs = (profile.bio || '').split(/\n+/).filter(Boolean);
  const ctaHref = normalizeLinkHref('spotlight', profile.spotlightUrl);
  const ctaLabel = profile.spotlightLabel || 'Visit my website';
  const theme = THEME_STYLES[profile.theme || 'minimal'] || THEME_STYLES.minimal;
  const isDark = isDarkTheme(profile.theme);
  const initials = getInitials(profile.displayName);
  const overlapsCover = Boolean(cover) && (layout === 'large-circle' || layout === 'small-circle');
  const avatarFallbackBg = isDark
    ? 'bg-zinc-800 text-zinc-200 border border-white/10'
    : 'bg-[#e2eaf4] text-[#1e3a5f] border border-[#cbd7e8]';

  const handleTrackLinkClick = (linkId: string) => {
    if (previewOnly || !profile.handle) return;
    const safeKey = linkId.replace(/[.$/[\]#]/g, '_');
    updateDoc(doc(db, 'profiles', profile.handle.toLowerCase()), {
      [`linkClicks.${safeKey}`]: increment(1),
    }).catch(() => {
      // ignore if Firestore rules restrict public link click writes
    });
  };

  const handleLeaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim() || !profile.handle) return;
    setContactError('');
    setSendingContact(true);
    try {
      const entry: VisitorContact = {
        id: Date.now().toString(),
        name: visitorName.trim(),
        phone: visitorPhone.trim(),
        ...(visitorEmail.trim() ? { email: visitorEmail.trim() } : {}),
        ...(visitorNote.trim() ? { note: visitorNote.trim() } : {}),
        createdAt: new Date().toLocaleDateString(),
      };
      await setDoc(
        doc(db, 'profiles', profile.handle.toLowerCase(), 'contacts', entry.id),
        entry
      );
      setContactSent(true);
      setVisitorName('');
      setVisitorPhone('');
      setVisitorEmail('');
      setVisitorNote('');
    } catch {
      setContactError('Could not share your contact right now. Please try again.');
    } finally {
      setSendingContact(false);
    }
  };

  if (profile.isPaused && !previewOnly) {
    return (
      <div
        className={
          frame
            ? `flex min-h-[380px] flex-col items-center justify-center px-8 py-16 text-center ${theme.bg} ${theme.text}`
            : `flex min-h-[100dvh] flex-col items-center justify-center px-6 py-16 text-center ${theme.bg} ${theme.text}`
        }
      >
        <div
          className={`w-full max-w-md rounded-3xl border p-8 ${
            isDark ? 'border-white/10 bg-white/5' : 'border-slate-200/80 bg-white shadow-sm'
          }`}
        >
          <span
            className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${
              isDark ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-50 text-amber-600'
            }`}
          >
            <PauseCircle className="h-6 w-6" />
          </span>
          <h1 className="font-display text-xl font-bold tracking-tight text-inherit">
            This page is temporarily paused
          </h1>
          <p className={`mt-2 text-sm leading-relaxed ${theme.muted}`}>
            The owner has paused their public profile for now. Check back later.
          </p>
          <a
            href="/"
            className={`mt-6 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${theme.button}`}
          >
            <span>Powered by eazzzyconnect</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        frame
          ? `h-auto px-8 py-10 text-left ${theme.bg} ${theme.text}`
          : `flex min-h-[100dvh] flex-col justify-between px-7 py-12 sm:px-12 lg:py-16 ${theme.bg} ${theme.text}`
      }
    >
      <div className="mx-auto w-full max-w-lg">
        {showCoverBanner && (cover || (layout === 'banner' && avatar)) && (
          <img
            src={cover || avatar}
            alt={profile.displayName || 'Cover'}
            className={`h-44 w-full rounded-2xl object-cover shadow-sm ${
              overlapsCover ? 'mb-0' : 'mb-6'
            }`}
          />
        )}

        {layout === 'large-circle' ? (
          <div className="flex flex-col items-center text-center">
            {avatar ? (
              <img
                src={avatar}
                alt={profile.displayName || 'Profile'}
                className={`mb-4 h-28 w-28 rounded-full object-cover shadow-md ${
                  cover
                    ? `relative z-10 -mt-14 ring-4 ${isDark ? 'ring-zinc-950' : 'ring-white'}`
                    : `ring-4 ${isDark ? 'ring-white/15' : 'ring-[#eef3f8]'}`
                }`}
              />
            ) : (
              <div
                aria-hidden="true"
                className={`mb-4 flex h-28 w-28 items-center justify-center rounded-full text-2xl font-bold tracking-wider shadow-sm ${avatarFallbackBg}`}
              >
                {initials || <User className="h-9 w-9 opacity-70" />}
              </div>
            )}
            <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-inherit">
              {profile.displayName || 'Your Name'}
            </h1>
            {(profile.headline || profile.location) && (
              <p className="mt-2 text-[15px] font-medium leading-snug text-inherit">
                {profile.headline || profile.location}
              </p>
            )}
          </div>
        ) : layout === 'small-circle' ? (
          <div className={`flex items-start gap-4 ${cover ? 'px-2 pt-2' : ''}`}>
            {avatar ? (
              <img
                src={avatar}
                alt={profile.displayName || 'Profile'}
                className={`h-16 w-16 shrink-0 rounded-full object-cover shadow-md ${
                  cover
                    ? `relative z-10 -mt-10 ring-4 ${isDark ? 'ring-zinc-950' : 'ring-white'}`
                    : `ring-2 ${isDark ? 'ring-white/15' : 'ring-[#eef3f8]'}`
                }`}
              />
            ) : (
              <div
                aria-hidden="true"
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-lg font-bold tracking-wider shadow-sm ${avatarFallbackBg}`}
              >
                {initials || <User className="h-6 w-6 opacity-70" />}
              </div>
            )}
            <div>
              <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-inherit">
                {profile.displayName || 'Your Name'}
              </h1>
              {(profile.headline || profile.location) && (
                <p className="mt-1.5 text-[15px] font-medium leading-snug text-inherit">
                  {profile.headline || profile.location}
                </p>
              )}
            </div>
          </div>
        ) : layout === 'banner' ? (
          <>
            <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-inherit">
              {profile.displayName || 'Your Name'}
            </h1>
            {(profile.headline || profile.location) && (
              <p className="mt-2 text-[15px] font-medium leading-snug text-inherit">
                {profile.headline || profile.location}
              </p>
            )}
          </>
        ) : (
          <div className="flex items-center gap-5">
            {avatar ? (
              <img
                src={avatar}
                alt={profile.displayName || 'Profile'}
                className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-sm"
              />
            ) : (
              <div
                aria-hidden="true"
                className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold tracking-wider shadow-sm ${avatarFallbackBg}`}
              >
                {initials || <User className="h-8 w-8 opacity-70" />}
              </div>
            )}
            <div>
              <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-inherit">
                {profile.displayName || 'Your Name'}
              </h1>
              {(profile.headline || profile.location) && (
                <p className="mt-2 text-[15px] font-medium leading-snug text-inherit">
                  {profile.headline || profile.location}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 flex w-full max-w-md flex-col gap-2.5">
          {ctaHref && (
            <a
              href={previewOnly ? undefined : ctaHref}
              target={previewOnly ? undefined : '_blank'}
              rel={previewOnly ? undefined : 'noreferrer'}
              onClick={previewOnly ? (e) => e.preventDefault() : undefined}
              className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition cursor-pointer ${theme.button}`}
            >
              <ExternalLink className="h-4 w-4" />
              {ctaLabel}
            </a>
          )}
          <div className={`grid gap-2.5 ${profile.email ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!previewOnly) saveContact(profile, nfcBaseUrl);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition active:scale-[0.98] cursor-pointer ${theme.button}`}
            >
              Save my contact
            </button>
            {profile.email && (
              <a
                href={previewOnly ? undefined : `mailto:${profile.email}`}
                onClick={previewOnly ? (e) => e.preventDefault() : undefined}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition active:scale-[0.98] cursor-pointer ${theme.button}`}
              >
                Send me an email
              </a>
            )}
          </div>
          {profile.allowContactBack && (
            <button
              type="button"
              onClick={() => {
                if (previewOnly) return;
                setContactSent(false);
                setContactError('');
                setContactModalOpen(true);
              }}
              className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition active:scale-[0.98] cursor-pointer ${theme.button}`}
            >
              <UserPlus className="h-4 w-4" />
              Share your contact with {profile.displayName?.split(' ')[0] || 'me'}
            </button>
          )}
        </div>

        <div className={`mt-6 max-w-md space-y-4 text-[15px] leading-relaxed ${theme.muted}`}>
          {paragraphs.map((text, idx) => (
            <p key={`${idx}-${text}`}>{text}</p>
          ))}
        </div>

        {profile.location && (
          <div className="mt-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9aa3b2]">
              Location
            </p>
            <p className={`mt-2 text-sm ${theme.muted}`}>{profile.location}</p>
          </div>
        )}

        {profile.links.length > 0 && (
          <div className="mt-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9aa3b2]">
              Links
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {profile.links.map((link) => {
                const href = normalizeLinkHref(link.platform, link.url);
                const hasUrl = Boolean(href);
                const disableNav = previewOnly || !hasUrl;
                const isDirectProtocol = href.startsWith('mailto:') || href.startsWith('tel:');
                return (
                  <a
                    key={link.id}
                    href={disableNav ? undefined : href}
                    target={disableNav || isDirectProtocol ? undefined : '_blank'}
                    rel={disableNav || isDirectProtocol ? undefined : 'noreferrer'}
                    onClick={
                      disableNav
                        ? (e) => e.preventDefault()
                        : () => handleTrackLinkClick(link.id)
                    }
                    title={link.label}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition active:scale-[0.98] ${
                      disableNav ? 'cursor-default' : 'cursor-pointer'
                    } ${theme.button}`}
                  >
                    <SocialIcon platform={link.platform} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{link.label || link.platform}</span>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Subtle viral acquisition footer on standalone tapped pages */}
      {!frame && !previewOnly && (
        <div className="mx-auto mt-14 w-full max-w-lg border-t border-current/10 pt-5 text-center">
          <a
            href="/"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition ${
              isDark
                ? 'border-white/10 bg-white/5 text-zinc-400 hover:border-white/20 hover:text-white'
                : 'border-slate-200/80 bg-white/70 text-slate-500 hover:border-slate-300 hover:text-[#0f172a]'
            }`}
          >
            <BrandLogo variant={isDark ? 'white' : 'black'} size="xs" />
            <span className="opacity-40">·</span>
            <span className="font-semibold">Get yours</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      )}

      {/* Visitor Contact Exchange Modal */}
      {contactModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Share your contact"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-left text-[#0f172a] shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0f172a]">
                  Share your contact
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Leave your details for {profile.displayName || `@${profile.handle}`}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {contactSent ? (
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <Check className="h-5 w-5" />
                </span>
                <p className="text-sm font-bold text-emerald-950">Contact shared!</p>
                <p className="text-xs text-emerald-800">
                  {profile.displayName || 'The owner'} now has your contact details in their dashboard.
                </p>
                <button
                  type="button"
                  onClick={() => setContactModalOpen(false)}
                  className="mt-2 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleLeaveContact} className="mt-5 space-y-3">
                {contactError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {contactError}
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Ama Serwaa"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="+233 24 000 0000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Email <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={visitorEmail}
                    onChange={(e) => setVisitorEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Quick note <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={visitorNote}
                    onChange={(e) => setVisitorNote(e.target.value)}
                    placeholder="Met at the conference!"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sendingContact}
                  className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f172a] py-3 text-sm font-semibold text-white transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {sendingContact ? 'Sharing…' : 'Share Contact'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function PublicProfileView({
  profile,
  nfcBaseUrl,
  standalone = false,
  backLabel = 'Back to builder',
  onBackToBuilder,
}: PublicProfileViewProps) {
  if (standalone) {
    return <AboutPage profile={profile} nfcBaseUrl={nfcBaseUrl} />;
  }

  return (
    <div className="bg-[#eef3f8]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#4e74aa]">
            <Wifi className="h-4 w-4 rotate-90" />
          </div>
          <p className="text-sm text-[#5c6778]">This is the page people see when they tap your card.</p>
        </div>
        <button
          type="button"
          onClick={onBackToBuilder}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-inherit hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </button>
      </div>
      <div className="mx-auto max-w-6xl overflow-hidden px-4 pb-10 sm:px-6">
        <div className="overflow-hidden rounded-xl shadow-sm">
          <AboutPage profile={profile} nfcBaseUrl={nfcBaseUrl} frame />
        </div>
      </div>
    </div>
  );
}
