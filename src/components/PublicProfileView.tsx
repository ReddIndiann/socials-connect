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
  const layout = profile.photoLayout || 'split';
  const paragraphs = (profile.bio || '').split(/\n+/).filter(Boolean);
  const ctaHref = profile.spotlightUrl;
  const ctaLabel = profile.spotlightLabel || 'Visit my website';

  return (
    <div
      className={
        frame
          ? 'h-auto bg-white px-8 py-10 text-left'
          : 'min-h-[100dvh] bg-white px-7 py-12 sm:px-12 lg:py-16'
      }
    >
      <div className="mx-auto max-w-lg">
        {layout === 'banner' && photo && (
          <img
            src={photo}
            alt={profile.displayName || 'Profile'}
            className="mb-6 h-44 w-full rounded-2xl object-cover shadow-sm"
          />
        )}

        {layout === 'large-circle' ? (
          <div className="flex flex-col items-center text-center">
            {photo && (
              <img
                src={photo}
                alt={profile.displayName || 'Profile'}
                className="mb-4 h-28 w-28 rounded-full object-cover ring-4 ring-[#eef3f8] shadow-sm"
              />
            )}
            <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-[#1a2332]">
              {profile.displayName || 'Your Name'}
            </h1>
            {(profile.headline || profile.location) && (
              <p className="mt-2 text-[15px] font-medium leading-snug text-[#1a2332]">
                {profile.headline || profile.location}
              </p>
            )}
          </div>
        ) : layout === 'small-circle' ? (
          <div className="flex items-center gap-4">
            {photo && (
              <img
                src={photo}
                alt={profile.displayName || 'Profile'}
                className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-[#eef3f8] shadow-sm"
              />
            )}
            <div>
              <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-[#1a2332]">
                {profile.displayName || 'Your Name'}
              </h1>
              {(profile.headline || profile.location) && (
                <p className="mt-1.5 text-[15px] font-medium leading-snug text-[#1a2332]">
                  {profile.headline || profile.location}
                </p>
              )}
            </div>
          </div>
        ) : layout === 'banner' ? (
          <>
            <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-[#1a2332]">
              {profile.displayName || 'Your Name'}
            </h1>
            {(profile.headline || profile.location) && (
              <p className="mt-2 text-[15px] font-medium leading-snug text-[#1a2332]">
                {profile.headline || profile.location}
              </p>
            )}
          </>
        ) : (
          <div className="flex items-center gap-5">
            {photo && (
              <img
                src={photo}
                alt={profile.displayName || 'Profile'}
                className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-sm"
              />
            )}
            <div>
              <h1 className="text-[15px] font-bold uppercase tracking-[0.16em] text-[#1a2332]">
                {profile.displayName || 'Your Name'}
              </h1>
              {(profile.headline || profile.location) && (
                <p className="mt-2 text-[15px] font-medium leading-snug text-[#1a2332]">
                  {profile.headline || profile.location}
                </p>
              )}
            </div>
          </div>
        )}

        {ctaHref ? (
          <a
            href={ctaHref}
            target="_blank"
            rel="noreferrer"
            className="mt-6 flex w-full max-w-md items-center justify-center gap-2 rounded-md bg-[#4e74aa] px-4 py-3 text-sm font-medium text-white hover:bg-[#426590]"
          >
            <ExternalLink className="h-4 w-4" />
            {ctaLabel}
          </a>
        ) : (
          <button
            type="button"
            onClick={() => saveContact(profile)}
            className="mt-6 flex w-full max-w-md items-center justify-center gap-2 rounded-md bg-[#4e74aa] px-4 py-3 text-sm font-medium text-white hover:bg-[#426590] cursor-pointer"
          >
            Save my contact
          </button>
        )}

        <div className="mt-6 max-w-md space-y-4 text-[15px] leading-relaxed text-[#3c4656]">
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>

        {profile.location && (
          <div className="mt-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9aa3b2]">
              Location
            </p>
            <p className="mt-2 text-sm text-[#3c4656]">{profile.location}</p>
          </div>
        )}

        {profile.links.length > 0 && (
          <div className="mt-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9aa3b2]">
              Links
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {profile.links.map((link) => (
                <a
                  key={link.id}
                  href={link.url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  title={link.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#5c6778] hover:bg-[#f2f4f7] hover:text-[#1a2332]"
                >
                  <SocialIcon platform={link.platform} className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>
        )}

        {ctaHref && (
          <button
            type="button"
            onClick={() => saveContact(profile)}
            className="mt-8 text-sm font-medium text-[#4e74aa] hover:underline cursor-pointer"
          >
            Save my contact
          </button>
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
