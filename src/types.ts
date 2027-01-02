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
  isPaused?: boolean;
  theme: ThemeId;
  photoLayout?: 'split' | 'large-circle' | 'small-circle' | 'banner';
  links: SocialLink[];
  nfcTaps: number;
  linkClicks?: Record<string, number>;
  lastHandleChangeAt?: number;
  previousHandles?: string[];
  redirectTo?: string;
  ownerId?: string;
  ownerEmail?: string;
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

export interface CardPricingConfig {
  currency: string;
  prices: Record<string, string>;
  disabledIds?: string[];
  deliveryNote?: string;
  deliveryFee?: string;
}

export interface AppSettingsConfig {
  nfcBaseUrl: string;
  defaultTheme: ThemeId;
  defaultPhotoLayout: 'small-circle' | 'split' | 'large-circle' | 'banner';
  acceptingOrders: boolean;
  pausedOrdersMessage: string;
  supportWhatsapp: string;
  supportEmail: string;
  adminEmails: string[];
}

export type SupportMessageStatus = 'open' | 'resolved';

export interface SupportMessage {
  id: string;
  name: string;
  email: string;
  handle?: string;
  topic: string;
  message: string;
  status: SupportMessageStatus;
  createdAt: string;
}

export interface VisitorContact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  note?: string;
  createdAt: string;
}

export type OrderStatus = 'pending' | 'programmed' | 'shipped' | 'delivered' | 'cancelled';

export type PaymentStatus = 'unpaid' | 'cash' | 'momo';

export type CardPrintStyle = 'name-only' | 'logo-only' | 'name-and-logo';

export interface CardOrder {
  id: string;
  ownerId?: string;
  handle: string;
  displayName: string;
  profileUrl: string;
  cardId: string;
  cardName: string;
  quantity?: number;
  unitPrice?: number;
  deliveryFee?: number;
  totalAmount?: number;
  currency?: string;
  paymentStatus?: PaymentStatus;
  adminNote?: string;
  deliveredAt?: string;
  logoUrl?: string;
  cardPrintStyle?: CardPrintStyle;
  cardPrintName?: string;
  cardPrintTitle?: string;
  shippingName: string;
  phone: string;
  shippingAddress: string;
  status: OrderStatus;
  createdAt: string;
}
