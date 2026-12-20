import { ArrowUpRight, Check, MapPin, UserPlus, Wifi } from 'lucide-react';
import { THEME_STYLES } from '../data/mockProfiles';
import { UserProfile } from '../types';
import { PLATFORM_META, SocialIcon } from './SocialIcon';

interface PhonePreviewProps {
  profile: UserProfile;
  compact?: boolean;
  onLinkClick?: (id: string) => void;
}

export function PhonePreview({ profile, compact = false, onLinkClick }: PhonePreviewProps) {
  const theme = THEME_STYLES[profile.theme];

  return (
    <div className={`relative mx-auto w-full ${compact ? 'max-w-[260px] sm:max-w-[265px]' : 'max-w-[290px] sm:max-w-[310px]'}`}>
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
            className={`relative overflow-hidden rounded-[2.3rem] ${theme.bg} transition-colors duration-300 flex flex-col justify-between ${
              compact ? 'min-h-[410px]' : 'min-h-[520px] sm:min-h-[600px]'
            }`}
          >
            {/* iOS Status Bar + Dynamic Island */}
            <div className="relative z-10 flex items-center justify-between px-6 pt-3 pb-2 text-[11px] font-semibold">
              <span className={theme.text}>9:41</span>

              {/* Dynamic Island */}
              <div className="absolute left-1/2 top-2.5 -translate-x-1/2 flex h-[22px] w-[84px] items-center justify-end rounded-full bg-black px-2 shadow-inner">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-900 ring-1 ring-zinc-800 flex items-center justify-center">
                  <span className="h-1 w-1 rounded-full bg-zinc-800" />
                </span>
              </div>

              {/* Signal / Wifi / Battery */}
              <div className={`flex items-center gap-1.5 ${theme.text}`}>
                <Wifi className="h-3 w-3" aria-hidden="true" />
                <div className="flex h-2.5 w-5 items-center rounded-[3px] border border-current p-[1px]">
                  <div className="h-full w-3/4 rounded-[1px] bg-current" />
                </div>
              </div>
            </div>

            {/* Browser / URL Pill */}
            <div className="px-4 pt-1 pb-3">
              <div className="mx-auto flex max-w-[200px] items-center justify-center gap-1.5 rounded-full bg-black/15 px-3 py-1 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className={`font-mono-tech text-[10px] truncate ${theme.text} opacity-85`}>
                  eazzzyconnect.io/{profile.handle || 'username'}
                </span>
              </div>
            </div>

            {/* Profile Content */}
            <div className="flex-1 px-4 sm:px-5 pb-4 flex flex-col justify-between">
              <div>
                {/* Avatar + Name (about.me editorial style) */}
                <div className="flex flex-col items-start text-left mt-2">
                  <div className="flex items-center gap-3.5">
                    <div className="relative shrink-0">
                      <img
                        src={
                          profile.avatarUrl ||
                          '/kwame-avatar.jpg'
                        }
                        alt={profile.displayName}
                        className={`${
                          compact ? 'h-14 w-14' : 'h-16 w-16'
                        } rounded-2xl object-cover ring-2 ring-white/25 shadow-md`}
                      />
                      <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-blue-400 text-white ring-2 ring-black/20">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3 className={`font-display text-lg font-bold tracking-tight truncate ${theme.text}`}>
                        {profile.displayName || 'Your Name'}
                      </h3>
                      {profile.headline && (
                        <p className={`mt-0.5 text-[11px] font-medium truncate ${theme.accent}`}>
                          {profile.headline}
                        </p>
                      )}
                      {profile.location && (
                        <p className={`mt-0.5 flex items-center gap-1 text-[11px] ${theme.muted}`}>
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{profile.location}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <p className={`mt-3.5 text-xs leading-relaxed ${theme.muted}`}>
                    {profile.bio || 'Add a short bio so people know what you do.'}
                  </p>
                </div>

                {/* Primary Action: Save Contact */}
                <button
                  type="button"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-400 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-150 hover:bg-blue-500 active:scale-[0.98] cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Save Contact
                </button>

                {profile.spotlightLabel && profile.spotlightUrl && (
                  <a
                    href={profile.spotlightUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${theme.button}`}
                  >
                    <span>{profile.spotlightLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}

                {/* Social Links */}
                <div className={`${compact ? 'mt-2.5 space-y-1.5' : 'mt-3.5 space-y-2'}`}>
                  {(compact ? profile.links.slice(0, 3) : profile.links).map((link) => {
                    const meta = PLATFORM_META[link.platform];
                    return (
                      <a
                        key={link.id}
                        href={link.url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onLinkClick?.(link.id)}
                        className={`group flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.98] ${theme.button}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`shrink-0 ${meta.color}`}>
                            <SocialIcon platform={link.platform} className="h-4 w-4" />
                          </span>
                          <span className="truncate text-xs font-medium">
                            {link.label || meta.label}
                          </span>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-50 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                      </a>
                    );
                  })}
                </div>
              </div>

              {/* Home Indicator */}
              <div className="mt-5 flex flex-col items-center gap-2">
                <span className={`text-[10px] ${theme.muted} opacity-75`}>
                  eazzzyconnect.io
                </span>
                <div className="h-1 w-24 rounded-full bg-current opacity-25" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
