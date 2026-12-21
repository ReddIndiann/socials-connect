import { ExternalLink, UserPlus } from 'lucide-react';
import { THEME_STYLES } from '../data/mockProfiles';
import { UserProfile } from '../types';
import { SocialIcon } from './SocialIcon';

interface PhonePreviewProps {
  profile: UserProfile;
  compact?: boolean;
  onLinkClick?: (id: string) => void;
}

export function PhonePreview({ profile, compact = false, onLinkClick }: PhonePreviewProps) {
  const avatar = profile.avatarUrl || profile.coverUrl;
  const cover = profile.coverUrl;
  const layout = profile.photoLayout || 'split';
  const ctaLabel = profile.spotlightLabel || 'Visit my website';
  const theme = THEME_STYLES[profile.theme || 'minimal'] || THEME_STYLES.minimal;

  return (
    <div
      className={`relative mx-auto w-full ${compact ? 'max-w-[270px] sm:max-w-[280px]' : 'max-w-[290px] sm:max-w-[310px]'
        }`}
    >
      {/* Hardware Side Buttons */}
      <div className="absolute -left-[3px] top-24 h-7 w-[3px] rounded-l-sm bg-zinc-700" />
      <div className="absolute -left-[3px] top-36 h-12 w-[3px] rounded-l-sm bg-zinc-700" />
      <div className="absolute -left-[3px] top-52 h-12 w-[3px] rounded-l-sm bg-zinc-700" />
      <div className="absolute -right-[3px] top-36 h-16 w-[3px] rounded-r-sm bg-zinc-700" />

      {/* Outer Titanium Frame */}
      <div className="relative rounded-[3rem] bg-gradient-to-b from-zinc-700 via-zinc-800 to-zinc-900 p-[3px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.35)]">
        {/* Inner Black Bezel */}
        <div className="relative rounded-[2.85rem] bg-[#0B0B0C] p-[9px]">
          {/* Screen */}
          <div
            className={`relative flex flex-col overflow-y-auto rounded-[2.3rem] ${theme.bg} ${theme.text} ${compact ? 'h-[450px]' : 'h-[540px] sm:h-[600px]'
              }`}
          >
            {/* iOS Status Bar + Dynamic Island */}
            <div className="sticky top-0 z-10 flex items-center justify-between bg-white/95 px-6 pt-3 pb-2 text-[11px] font-semibold text-inherit backdrop-blur-sm">
              <span>9:41</span>

              {/* Dynamic Island */}
              <div className="absolute left-1/2 top-2.5 flex h-[22px] w-[84px] -translate-x-1/2 items-center justify-end rounded-full bg-black px-2 shadow-inner">
                <span className="flex h-2.5 w-2.5 items-center justify-center rounded-full bg-zinc-900 ring-1 ring-zinc-800">
                  <span className="h-1 w-1 rounded-full bg-zinc-800" />
                </span>
              </div>

              <span className="text-[10px] font-medium text-slate-400">5G</span>
            </div>

            {/* Mobile-tailored AboutPage Content */}
            <div className="flex-1 px-5 pt-4 pb-6 text-left">
              {(cover || (layout === 'banner' && avatar)) && (
                <img
                  src={cover || avatar}
                  alt={profile.displayName || 'Cover'}
                  className={`h-28 w-full rounded-xl object-cover shadow-sm ${
                    cover && layout !== 'banner' ? 'mb-0' : 'mb-4'
                  }`}
                />
              )}

              {layout === 'large-circle' ? (
                <div className="flex flex-col items-center text-center">
                  {avatar && (
                    <img
                      src={avatar}
                      alt={profile.displayName || 'Profile'}
                      className={`mb-3 h-20 w-20 rounded-full object-cover shadow-md ${
                        cover ? 'relative z-10 -mt-10 ring-4 ring-white' : 'ring-2 ring-[#eef3f8]'
                      }`}
                    />
                  )}
                  <h3 className="text-[13px] font-bold uppercase tracking-[0.14em] text-inherit">
                    {profile.displayName || 'Your Name'}
                  </h3>
                  {(profile.headline || profile.location) && (
                    <p className="mt-1 text-xs font-medium leading-snug ${theme.muted}">
                      {profile.headline || profile.location}
                    </p>
                  )}
                </div>
              ) : layout === 'small-circle' ? (
                <div className={`flex items-start gap-3 ${cover ? 'px-1.5 pt-1.5' : ''}`}>
                  {avatar && (
                    <img
                      src={avatar}
                      alt={profile.displayName || 'Profile'}
                      className={`h-12 w-12 shrink-0 rounded-full object-cover shadow-md ${
                        cover ? 'relative z-10 -mt-7 ring-4 ring-white' : 'ring-2 ring-[#eef3f8]'
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="text-[13px] font-bold uppercase tracking-[0.14em] text-inherit truncate">
                      {profile.displayName || 'Your Name'}
                    </h3>
                    {(profile.headline || profile.location) && (
                      <p className="mt-1 text-xs font-medium leading-snug ${theme.muted} line-clamp-2">
                        {profile.headline || profile.location}
                      </p>
                    )}
                  </div>
                </div>
              ) : layout === 'banner' ? (
                <div>
                  <h3 className="text-[13px] font-bold uppercase tracking-[0.14em] text-inherit">
                    {profile.displayName || 'Your Name'}
                  </h3>
                  {(profile.headline || profile.location) && (
                    <p className="mt-1 text-xs font-medium leading-snug ${theme.muted}">
                      {profile.headline || profile.location}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-3.5">
                  {avatar && (
                    <img
                      src={avatar}
                      alt={profile.displayName || 'Profile'}
                      className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-sm"
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="text-[13px] font-bold uppercase tracking-[0.14em] text-inherit truncate">
                      {profile.displayName || 'Your Name'}
                    </h3>
                    {(profile.headline || profile.location) && (
                      <p className="mt-1 text-xs font-medium leading-snug ${theme.muted} line-clamp-2">
                        {profile.headline || profile.location}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {profile.spotlightUrl ? (
                <a
                  href={profile.spotlightUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition ${theme.button}`}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="truncate">{ctaLabel}</span>
                </a>
              ) : (
                <button
                  type="button"
                  className={`mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition ${theme.button}`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Save my contact
                </button>
              )}

              {profile.bio && (
                <p className="mt-4 text-xs leading-relaxed ${theme.muted}">
                  {profile.bio}
                </p>
              )}

              {profile.location && (
                <div className="mt-5">
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9aa3b2]">
                    Location
                  </p>
                  <p className="mt-1 text-xs ${theme.muted}">{profile.location}</p>
                </div>
              )}

              {profile.links.length > 0 && (
                <div className="mt-5">
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9aa3b2]">
                    Links
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {profile.links.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => onLinkClick?.(link.id)}
                    title={link.label}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer ${theme.button}`}
                  >
                    <SocialIcon platform={link.platform} className="h-4 w-4" />
                  </button>
                    ))}
                  </div>
                </div>
              )}

              {profile.spotlightUrl && (
                <p className="mt-5 text-xs font-medium text-[#4e74aa]">
                  Save my contact
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
