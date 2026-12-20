import { ArrowLeft, ExternalLink, Wifi } from 'lucide-react';
import { UserProfile } from '../types';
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
  a.click();
  URL.revokeObjectURL(url);
}

export function AboutPage({
  profile,
  frame = false,
}: {
  profile: UserProfile;
  frame?: boolean;
}) {
  const photo = profile.coverUrl || profile.avatarUrl;
  const paragraphs = (profile.bio || '').split(/\n+/).filter(Boolean);
  const ctaHref = profile.spotlightUrl;
  const ctaLabel = profile.spotlightLabel || 'Visit my website';

  return (
    <div
      className={
        frame
          ? 'flex h-auto flex-col overflow-hidden bg-[#f8fafc] text-left md:h-[540px]'
          : 'flex min-h-[100dvh] flex-col bg-[#f8fafc]'
      }
    >
      {/* Top Dark Digital-Card Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] px-6 py-8 text-white sm:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#2563eb]/25 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {photo ? (
              <img
                src={photo}
                alt={profile.displayName || 'Profile'}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white/20 sm:h-20 sm:w-20"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-xl font-bold text-white ring-2 ring-white/20 sm:h-20 sm:w-20">
                {(profile.displayName || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {profile.displayName || 'Your Name'}
              </h1>
              {(profile.headline || profile.location) && (
                <p className="mt-1 text-sm text-slate-300">
                  {profile.headline || profile.location}
                </p>
              )}
              {profile.location && profile.headline && (
                <p className="mt-1 text-xs font-medium text-slate-400">{profile.location}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {ctaHref && (
              <a
                href={ctaHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#2563eb] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {ctaLabel}
              </a>
            )}
            <button
              type="button"
              onClick={() => saveContact(profile)}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/20 cursor-pointer"
            >
              Save my contact
            </button>
          </div>
        </div>
      </div>

      {/* Bento Body */}
      <div
        className={`grid gap-5 p-6 sm:p-8 ${
          frame
            ? 'flex-1 overflow-y-auto md:grid-cols-[1.2fr_0.8fr]'
            : 'mx-auto w-full max-w-5xl flex-1 lg:grid-cols-[1.2fr_0.8fr]'
        }`}
      >
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">About</p>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            {paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-5">
          {profile.links.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Links</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {profile.links.map((link) => (
                  <a
                    key={link.id}
                    href={link.url || '#'}
                    target="_blank"
                    rel="noreferrer"
                    title={link.label}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#2563eb]/40 hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                  >
                    <SocialIcon platform={link.platform} className="h-4 w-4" />
                    <span>{link.label || link.platform}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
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
          <p className="text-sm text-[#3c4656]">This is the page people see when they tap your card.</p>
        </div>
        <button
          type="button"
          onClick={onBackToBuilder}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1a2332] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to builder
        </button>
      </div>
      <div className="mx-auto max-w-6xl overflow-hidden px-4 pb-10 sm:px-6">
        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          <AboutPage profile={profile} frame />
        </div>
      </div>
    </div>
  );
}
