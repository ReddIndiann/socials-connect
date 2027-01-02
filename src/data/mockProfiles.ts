import { NfcProduct, ThemeId, UserProfile } from '../types';

export const THEME_STYLES: Record<
  ThemeId,
  {
    name: string;
    desc: string;
    isDark: boolean;
    bg: string;
    card: string;
    button: string;
    accent: string;
    text: string;
    muted: string;
  }
> = {
  minimal: {
    name: 'Warm Paper',
    desc: 'Clean light surface',
    isDark: false,
    bg: 'bg-[#F4F7FB]',
    card: 'bg-white border-[#D6E0EE] shadow-sm',
    button: 'bg-white hover:bg-[#EAF0F8] border-[#CBD7E8] text-[#021849]',
    accent: 'text-[#60A5FA]',
    text: 'text-[#021849]',
    muted: 'text-[#4A5D7A]',
  },
  midnight: {
    name: 'Midnight',
    desc: 'Sleek matte dark',
    isDark: true,
    bg: 'bg-zinc-950',
    card: 'bg-zinc-900/90 border-white/10',
    button: 'bg-white/10 hover:bg-white/15 border-white/15 text-white',
    accent: 'text-zinc-300',
    text: 'text-white',
    muted: 'text-zinc-400',
  },
  sand: {
    name: 'Warm Sand',
    desc: 'Editorial cream',
    isDark: false,
    bg: 'bg-[#FAF6F0]',
    card: 'bg-white border-[#E6DDD0] shadow-sm',
    button: 'bg-white hover:bg-[#F3ECE1] border-[#D8CBB8] text-[#2C241B]',
    accent: 'text-[#B45309]',
    text: 'text-[#2C241B]',
    muted: 'text-[#6B5B4B]',
  },
  aurora: {
    name: 'Aurora Glass',
    desc: 'Emerald & cyan night',
    isDark: true,
    bg: 'bg-gradient-to-br from-emerald-950 via-slate-900 to-cyan-950',
    card: 'bg-emerald-950/60 border-emerald-400/20',
    button: 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/25 text-emerald-50',
    accent: 'text-emerald-400',
    text: 'text-white',
    muted: 'text-emerald-200/70',
  },
  ocean: {
    name: 'Ocean Deep',
    desc: 'Deep navy & sky',
    isDark: true,
    bg: 'bg-gradient-to-b from-sky-950 via-blue-950 to-slate-950',
    card: 'bg-sky-950/60 border-sky-400/20',
    button: 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/25 text-sky-50',
    accent: 'text-sky-400',
    text: 'text-white',
    muted: 'text-sky-200/70',
  },
  forest: {
    name: 'Forest Gold',
    desc: 'Rich green & gold',
    isDark: true,
    bg: 'bg-gradient-to-br from-emerald-950 via-stone-950 to-amber-950',
    card: 'bg-emerald-950/60 border-amber-400/20',
    button: 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/25 text-amber-50',
    accent: 'text-amber-400',
    text: 'text-white',
    muted: 'text-stone-300',
  },
  sunset: {
    name: 'Sunset Pulse',
    desc: 'Rose & warm amber',
    isDark: true,
    bg: 'bg-gradient-to-br from-rose-950 via-slate-950 to-amber-950',
    card: 'bg-rose-950/50 border-rose-400/20',
    button: 'bg-gradient-to-r from-rose-500/20 to-amber-500/20 hover:from-rose-500/30 hover:to-amber-500/30 border-rose-400/25 text-white',
    accent: 'text-rose-400',
    text: 'text-white',
    muted: 'text-rose-200/70',
  },
  crimson: {
    name: 'Crimson Velvet',
    desc: 'Bold ruby & noir',
    isDark: true,
    bg: 'bg-gradient-to-b from-red-950 via-neutral-950 to-black',
    card: 'bg-red-950/50 border-red-400/20',
    button: 'bg-red-500/15 hover:bg-red-500/25 border-red-400/25 text-red-50',
    accent: 'text-red-400',
    text: 'text-white',
    muted: 'text-red-200/70',
  },
};

export const ALL_THEMES: ThemeId[] = [
  'minimal',
  'midnight',
  'sand',
  'aurora',
  'ocean',
  'forest',
  'sunset',
  'crimson',
];

export function isDarkTheme(theme?: ThemeId): boolean {
  return Boolean(THEME_STYLES[theme || 'minimal']?.isDark);
}

export const DEFAULT_PROFILE: UserProfile = {
  handle: 'kwamemensah',
  displayName: 'Kwame Mensah',
  headline: 'Product Designer and Creator in Accra, Ghana',
  bio: 'Hey, I’m Kwame. I design products and help teams ship clear, simple experiences.\nI share my work, socials, and contact on one page. Tap my card or scan my code and you are here.',
  avatarUrl: '/kwame-avatar.jpg',
  coverUrl: '/kwame-avatar.jpg',
  location: 'Accra, Ghana',
  spotlightLabel: 'Visit my portfolio',
  spotlightUrl: 'https://example.com',
  badge: 'Pro NFC',
  theme: 'minimal',
  photoLayout: 'small-circle',
  nfcTaps: 0,
  links: [
    {
      id: '1',
      platform: 'instagram',
      label: 'Instagram — Daily Design',
      url: 'https://instagram.com',
      clicks: 540,
    },
    {
      id: '2',
      platform: 'linkedin',
      label: 'LinkedIn — Work & Case Studies',
      url: 'https://linkedin.com',
      clicks: 412,
    },
    {
      id: '3',
      platform: 'youtube',
      label: 'YouTube — UI/UX Breakdowns',
      url: 'https://youtube.com',
      clicks: 289,
    },
    {
      id: '4',
      platform: 'website',
      label: 'Portfolio & Booking',
      url: 'https://example.com',
      clicks: 187,
    },
  ],
};

export const NFC_PRODUCTS: NfcProduct[] = [
  {
    id: 'plain-white',
    name: 'Plain White Card',
    tagline: 'Clean, minimal matte white NFC card.',
    price: 'GH₵ 150',
    material: 'Matte PVC',
    gradient: 'from-slate-100 via-white to-slate-200',
  },
  {
    id: 'plain-black',
    name: 'Plain Black Card',
    tagline: 'Sleek matte black NFC card for your wallet.',
    price: 'GH₵ 180',
    material: 'Matte PVC',
    badge: 'Popular',
    gradient: 'from-slate-800 via-slate-900 to-black',
  },
  {
    id: 'custom-logo',
    name: 'Custom Card with Logo',
    tagline: 'Upload your own logo or brand mark for printing.',
    price: 'GH₵ 250',
    material: 'Custom Print',
    badge: 'Custom',
    gradient: 'from-blue-600 via-indigo-700 to-slate-900',
  },
];

export const EXAMPLE_PROFILES: UserProfile[] = [
  {
    ...DEFAULT_PROFILE,
    handle: 'kwamemensah',
    displayName: 'Kwame Mensah',
    headline: 'Product Designer and Creator in Accra, Ghana',
    bio: 'Hey, I’m Kwame. I design products and help teams ship clear, simple experiences.\nTap my card or scan my code to see my work, socials, and contact on one page.',
    avatarUrl:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
    coverUrl: '',
    showCover: false,
    location: 'Accra, Ghana',
    email: 'kwame@eazzzyconnect.com',
    spotlightLabel: 'Visit my portfolio',
    spotlightUrl: 'https://eazzzyconnect.com',
    theme: 'minimal',
    photoLayout: 'small-circle',
    allowContactBack: true,
    links: [
      { id: 'ex-k-1', platform: 'instagram', label: 'Instagram — Daily Design', url: 'https://instagram.com' },
      { id: 'ex-k-2', platform: 'linkedin', label: 'LinkedIn — Case Studies', url: 'https://linkedin.com' },
      { id: 'ex-k-3', platform: 'youtube', label: 'YouTube — UI/UX Breakdowns', url: 'https://youtube.com' },
      { id: 'ex-k-4', platform: 'website', label: 'Portfolio & Booking', url: 'https://eazzzyconnect.com' },
    ],
  },
  {
    ...DEFAULT_PROFILE,
    handle: 'amaserwaa',
    displayName: 'Ama Serwaa',
    headline: 'Brand Strategist & Founder in Kumasi',
    bio: 'Helping growing businesses craft clear positioning and memorable visual identities.\nAll my links, consultation calendar, and contact info in one tap.',
    avatarUrl:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=240&q=80',
    coverUrl: '',
    showCover: false,
    location: 'Kumasi, Ghana',
    email: 'ama@serwaastudio.com',
    spotlightLabel: 'Book a discovery call',
    spotlightUrl: 'https://eazzzyconnect.com',
    theme: 'sand',
    photoLayout: 'small-circle',
    allowContactBack: true,
    links: [
      { id: 'ex-a-1', platform: 'linkedin', label: 'LinkedIn — Strategy', url: 'https://linkedin.com' },
      { id: 'ex-a-2', platform: 'instagram', label: 'Instagram — Brand Lab', url: 'https://instagram.com' },
      { id: 'ex-a-3', platform: 'whatsapp', label: 'WhatsApp Business', url: 'https://wa.me/233240000000' },
      { id: 'ex-a-4', platform: 'website', label: 'Studio Website', url: 'https://eazzzyconnect.com' },
    ],
  },
  {
    ...DEFAULT_PROFILE,
    handle: 'nadiaosei',
    displayName: 'Nadia Osei',
    headline: 'Editorial & Commercial Photographer',
    bio: 'Shooting portraits, campaigns, and brand stories across West Africa.\nScan my code on set to grab my socials, recent lookbooks, or save my number.',
    avatarUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80',
    coverUrl: '',
    showCover: false,
    location: 'Accra, Ghana',
    email: 'nadia@oseivisuals.com',
    spotlightLabel: 'View recent shoots',
    spotlightUrl: 'https://eazzzyconnect.com',
    theme: 'midnight',
    photoLayout: 'small-circle',
    allowContactBack: true,
    links: [
      { id: 'ex-n-1', platform: 'instagram', label: 'Instagram — Lookbooks', url: 'https://instagram.com' },
      { id: 'ex-n-2', platform: 'behance', label: 'Behance — Campaigns', url: 'https://behance.net' },
      { id: 'ex-n-3', platform: 'whatsapp', label: 'Book a Shoot', url: 'https://wa.me/233240000000' },
      { id: 'ex-n-4', platform: 'youtube', label: 'Behind the Scenes', url: 'https://youtube.com' },
    ],
  },
];
