export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'snapchat'
  | 'youtube'
  | 'x'
  | 'linkedin'
  | 'github'
  | 'website'
  | 'email'
  | 'whatsapp'
  | 'spotify'
  | 'applemusic'
  | 'audiomack'
  | 'phone'
  | 'facebook'
  | 'telegram'
  | 'behance'
  | 'dribbble';

export type ThemeId =
  | 'midnight'
  | 'aurora'
  | 'minimal'
  | 'sunset'
  | 'ocean'
  | 'forest'
  | 'crimson'
  | 'sand';

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  clicks?: number;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface UserProfile {
  handle: string;
  displayName: string;
  headline?: string;
  bio: string;
  avatarUrl: string;
  coverUrl?: string;
  showCover?: boolean;
  location?: string;
  email?: string;
  phone?: string;
  phones?: string[];
  badge?: string;
  spotlightLabel?: string;
  spotlightUrl?: string;
  allowContactBack?: boolean;
  theme: ThemeId;
  photoLayout?: 'split' | 'large-circle' | 'small-circle' | 'banner';
  links: SocialLink[];
  nfcTaps: number;
}

export interface NfcProduct {
  id: string;
  name: string;
  tagline: string;
  price: string;
  material: string;
  badge?: string;
  gradient: string;
}

export type OrderStatus = 'pending' | 'programmed' | 'shipped';

export interface CardOrder {
  id: string;
  handle: string;
  displayName: string;
  profileUrl: string;
  cardId: string;
  cardName: string;
  shippingName: string;
  phone: string;
  shippingAddress: string;
  status: OrderStatus;
  createdAt: string;
}
