import { ArrowLeft, ExternalLink, User, Wifi } from 'lucide-react';
import { THEME_STYLES } from '../data/mockProfiles';
import { UserProfile } from '../types';
import { getInitials } from './ImageCropModal';
import { SocialIcon } from './SocialIcon';

interface PublicProfileViewProps {
  profile: UserProfile;
  standalone?: boolean;
  onBackToBuilder: () => void;
}

function saveContact(profile: UserProfile) {
  const phoneList =
    profile.phones && profile.phones.length > 0
      ? profile.phones.filter((p) => p.trim())
      : profile.phone
        ? [profile.phone]
        : [];

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${profile.displayName || 'eazzzyconnect User'}`,
    profile.email ? `EMAIL:${profile.email.trim()}` : '',
    ...phoneList.map((p) => `TEL;TYPE=CELL:${p.trim()}`),
    profile.bio ? `NOTE:${profile.bio.replace(/\n/g, ' ')}` : '',
    `URL:https://one-tap-9d82b.web.app/?u=${profile.handle}`,
    'END:VCARD',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\n')], { type: 'text/vcard;charset=utf-8' });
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
  frame = false,
  previewOnly = false,
}: {
  profile: UserProfile;
  frame?: boolean;
  previewOnly?: boolean;
}) {
  const showCoverBanner = profile.showCover !== false;
  const cover = showCoverBanner ? profile.coverUrl : undefined;
  const avatar = profile.avatarUrl || cover;
  const layout = profile.photoLayout || 'small-circle';
  const paragraphs = (profile.bio || '').split(/\n+/).filter(Boolean);
  const ctaHref = profile.spotlightUrl;
  const ctaLabel = profile.spotlightLabel || 'Visit my website';
  const theme = THEME_STYLES[profile.theme || 'minimal'] || THEME_STYLES.minimal;
  const isDark = profile.theme === 'midnight';
  const initials = getInitials(profile.displayName);
  const overlapsCover = Boolean(cover) && (layout === 'large-circle' || layout === 'small-circle');
  const avatarFallbackBg = isDark
    ? 'bg-zinc-800 text-zinc-200 border border-white/10'
    : 'bg-[#e2eaf4] text-[#1e3a5f] border border-[#cbd7e8]';

  return (
    <div
      className={
        frame
          ? `h-auto px-8 py-10 text-left ${theme.bg} ${theme.text}`
          : `min-h-[100dvh] px-7 py-12 sm:px-12 lg:py-16 ${theme.bg} ${theme.text}`
      }
    >
      <div className="mx-auto max-w-lg">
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
                if (!previewOnly) saveContact(profile);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition cursor-pointer ${theme.button}`}
            >
              Save my contact
            </button>
            {profile.email && (
              <a
                href={previewOnly ? undefined : `mailto:${profile.email}`}
                onClick={previewOnly ? (e) => e.preventDefault() : undefined}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition cursor-pointer ${theme.button}`}
              >
                Send me an email
              </a>
            )}
          </div>
        </div>

        <div className={`mt-6 max-w-md space-y-4 text-[15px] leading-relaxed ${theme.muted}`}>
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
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
                const hasUrl = Boolean(link.url?.trim());
                const disableNav = previewOnly || !hasUrl;
                return (
                  <a
                    key={link.id}
                    href={disableNav ? undefined : link.url}
                    target={disableNav ? undefined : '_blank'}
                    rel={disableNav ? undefined : 'noreferrer'}
                    onClick={disableNav ? (e) => e.preventDefault() : undefined}
                    title={link.label}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors ${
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
    </div>
  );
}

export function PublicProfileView({
  profile,
  standalone = false,
  onBackToBuilder,
}: PublicProfileViewProps) {
  if (standalone) {
    return <AboutPage profile={profile} />;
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
          Back to builder
        </button>
      </div>
      <div className="mx-auto max-w-6xl overflow-hidden px-4 pb-10 sm:px-6">
        <div className="overflow-hidden rounded-xl shadow-sm">
          <AboutPage profile={profile} frame />
        </div>
      </div>
    </div>
  );
}
