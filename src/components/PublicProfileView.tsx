import { ArrowLeft, ArrowUpRight, Check, MapPin, UserPlus, Wifi } from 'lucide-react';
import { THEME_STYLES } from '../data/mockProfiles';
import { UserProfile } from '../types';
import { PhonePreview } from './PhonePreview';
import { PLATFORM_META, SocialIcon } from './SocialIcon';

interface PublicProfileViewProps {
  profile: UserProfile;
  standalone?: boolean;
  onBackToBuilder: () => void;
}

export function PublicProfileView({
  profile,
  standalone = false,
  onBackToBuilder,
}: PublicProfileViewProps) {
  const theme = THEME_STYLES[profile.theme];

  const handleSaveContact = () => {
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
  };

  if (standalone) {
    return (
      <div className={`min-h-[100dvh] ${theme.bg} px-4 pt-[max(40px,env(safe-area-inset-top))] pb-[max(40px,env(safe-area-inset-bottom))] flex flex-col items-center justify-between overflow-hidden overscroll-behavior-contain [touch-action:manipulation]`}>
        <div className="w-full max-w-md mx-auto">
          {/* Avatar + Name */}
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <img
                src={
                  profile.avatarUrl ||
                  '/kwame-avatar.jpg'
                }
                alt={profile.displayName}
                className="h-24 w-24 rounded-full object-cover ring-2 ring-black/10 shadow-md"
              />
              <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-[#00E58B] text-white ring-2 ring-white">
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </span>
            </div>

            <h1 className={`mt-4 font-display text-2xl font-bold tracking-tight ${theme.text} [overflow-wrap:anywhere]`}>
              {profile.displayName || 'Your Name'}
            </h1>

            {profile.location && (
              <p className={`mt-1 flex items-center gap-1 text-xs ${theme.muted}`}>
                <MapPin className="h-3.5 w-3.5" />
                {profile.location}
              </p>
            )}

            <p className={`mt-3 text-sm leading-relaxed ${theme.muted} max-w-sm line-clamp-3`}>
              {profile.bio}
            </p>
          </div>

          {/* Save Contact */}
          <button
            type="button"
            onClick={handleSaveContact}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00E58B] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#00C978] cursor-pointer [touch-action:manipulation]"
          >
            <UserPlus className="h-4 w-4" />
            Save Contact
          </button>

          {/* Social Links */}
          <div className="mt-5 space-y-3">
            {profile.links.map((link) => {
              const meta = PLATFORM_META[link.platform];
              return (
                <a
                  key={link.id}
                  href={link.url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className={`group flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition ${theme.button} [touch-action:manipulation]`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`shrink-0 ${meta.color}`}>
                      <SocialIcon platform={link.platform} className="h-5 w-5" />
                    </span>
                    <span className="truncate text-sm font-medium">
                      {link.label || meta.label}
                    </span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 opacity-50 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </a>
              );
            })}
          </div>
        </div>

        <footer className={`mt-12 text-xs ${theme.muted} opacity-75`}>
          eazzzyconnect.io/{profile.handle}
        </footer>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-[#D6E0EE] bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00E58B]/10 text-[#00E58B]">
            <Wifi className="h-5 w-5 rotate-90" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#021849]">
              NFC Tag Scanned
            </p>
            <p className="text-xs text-[#4A5D7A]">
              This is the public page visitors see when they tap your card or tag.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToBuilder}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-3.5 py-2 text-xs font-semibold text-[#021849] hover:bg-[#EAF0F8] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Builder
        </button>
      </div>

      <PhonePreview profile={profile} />
    </div>
  );
}
