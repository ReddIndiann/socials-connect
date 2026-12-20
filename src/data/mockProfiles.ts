import { NfcProduct, ThemeId, UserProfile } from '../types';

export const THEME_STYLES: Record<
  ThemeId,
  {
    name: string;
    bg: string;
    card: string;
    button: string;
    accent: string;
    text: string;
    muted: string;
  }
> = {
  midnight: {
    name: 'Midnight Obsidian',
    bg: 'bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950',
    card: 'bg-slate-900/80 border-white/10',
    button: 'bg-white/10 hover:bg-white/15 border-white/15 text-white',
    accent: 'text-indigo-400',
    text: 'text-white',
    muted: 'text-slate-400',
  },
  aurora: {
    name: 'Aurora Glass',
    bg: 'bg-gradient-to-br from-emerald-950 via-slate-900 to-cyan-950',
    card: 'bg-emerald-950/60 border-emerald-400/20',
    button: 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/25 text-emerald-50',
    accent: 'text-emerald-400',
    text: 'text-white',
    muted: 'text-emerald-200/70',
  },
  minimal: {
    name: 'Warm Paper',
    bg: 'bg-[#F4F7FB]',
    card: 'bg-white border-[#D6E0EE] shadow-sm',
    button: 'bg-white hover:bg-[#EAF0F8] border-[#CBD7E8] text-[#021849]',
    accent: 'text-[#60A5FA]',
    text: 'text-[#021849]',
    muted: 'text-[#4A5D7A]',
  },
  sunset: {
    name: 'Sunset Pulse',
    bg: 'bg-gradient-to-br from-rose-950 via-slate-950 to-amber-950',
    card: 'bg-rose-950/50 border-rose-400/20',
    button: 'bg-gradient-to-r from-rose-500/20 to-amber-500/20 hover:from-rose-500/30 hover:to-amber-500/30 border-rose-400/25 text-white',
    accent: 'text-rose-400',
    text: 'text-white',
    muted: 'text-rose-200/70',
  },
  ocean: {
    name: 'Ocean Deep',
    bg: 'bg-gradient-to-b from-sky-950 via-blue-950 to-slate-950',
    card: 'bg-sky-950/60 border-sky-400/20',
    button: 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/25 text-sky-50',
    accent: 'text-sky-400',
    text: 'text-white',
    muted: 'text-sky-200/70',
  },
  forest: {
    name: 'Forest Gold',
    bg: 'bg-gradient-to-br from-emerald-950 via-stone-950 to-amber-950',
    card: 'bg-emerald-950/60 border-amber-400/20',
    button: 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/25 text-amber-50',
    accent: 'text-amber-400',
    text: 'text-white',
    muted: 'text-stone-300',
  },
  crimson: {
    name: 'Crimson Velvet',
    bg: 'bg-gradient-to-b from-red-950 via-neutral-950 to-black',
    card: 'bg-red-950/50 border-red-400/20',
    button: 'bg-red-500/15 hover:bg-red-500/25 border-red-400/25 text-red-50',
    accent: 'text-red-400',
    text: 'text-white',
    muted: 'text-red-200/70',
  },
  sand: {
    name: 'Warm Sand',
    bg: 'bg-[#FAF6F0]',
    card: 'bg-white border-[#E6DDD0] shadow-sm',
    button: 'bg-white hover:bg-[#F3ECE1] border-[#D8CBB8] text-[#2C241B]',
    accent: 'text-[#B45309]',
    text: 'text-[#2C241B]',
    muted: 'text-[#6B5B4B]',
  },
};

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
  nfcTaps: 1428,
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
    id: 'matte-card',
    name: 'Matte Black NFC Card',
    tagline: 'Laser-engraved PVC or anodized metal card for your wallet.',
    price: 'GH₵ 250',
    material: 'Anodized Aluminum',
    badge: 'Most Popular',
    gradient: 'from-slate-800 via-slate-900 to-black',
  },
  {
    id: 'epoxy-tag',
    name: 'Epoxy Phone Tag',
    tagline: '3M adhesive NFC disc that sticks cleanly to any phone case.',
    price: 'GH₵ 150',
    material: 'Waterproof Epoxy',
    badge: 'Creator Pick',
    gradient: 'from-indigo-600 via-violet-700 to-purple-900',
  },
  {
    id: 'metal-pro',
    name: 'Brushed Titanium Card',
    tagline: 'Heavyweight executive card with custom QR + NFC dual-chip.',
    price: 'GH₵ 450',
    material: 'Brushed Titanium',
    gradient: 'from-zinc-700 via-neutral-800 to-stone-950',
  },
];
