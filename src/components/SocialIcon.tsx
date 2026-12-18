import {
  Ghost,
  Github,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Music,
  Share2,
  Twitter,
  Youtube,
} from 'lucide-react';
import { SocialPlatform } from '../types';

export const PLATFORM_META: Record<
  SocialPlatform,
  { label: string; color: string; placeholder: string }
> = {
  instagram: { label: 'Instagram', color: 'text-pink-400', placeholder: 'https://instagram.com/username' },
  tiktok: { label: 'TikTok', color: 'text-cyan-400', placeholder: 'https://tiktok.com/@username' },
  snapchat: { label: 'Snapchat', color: 'text-yellow-400', placeholder: 'https://snapchat.com/add/username' },
  youtube: { label: 'YouTube', color: 'text-red-400', placeholder: 'https://youtube.com/@channel' },
  x: { label: 'X / Twitter', color: 'text-sky-400', placeholder: 'https://x.com/username' },
  linkedin: { label: 'LinkedIn', color: 'text-blue-400', placeholder: 'https://linkedin.com/in/username' },
  github: { label: 'GitHub', color: 'text-slate-300', placeholder: 'https://github.com/username' },
  website: { label: 'Website', color: 'text-indigo-400', placeholder: 'https://yoursite.com' },
  email: { label: 'Email', color: 'text-amber-400', placeholder: 'mailto:you@example.com' },
  whatsapp: { label: 'WhatsApp', color: 'text-emerald-400', placeholder: 'https://wa.me/1234567890' },
  spotify: { label: 'Spotify', color: 'text-green-400', placeholder: 'https://open.spotify.com/...' },
};

export function SocialIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'instagram':
      return <Instagram className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'x':
      return <Twitter className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'github':
      return <Github className={className} />;
    case 'email':
      return <Mail className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'spotify':
      return <Music className={className} />;
    case 'tiktok':
      return <Share2 className={className} />;
    case 'snapchat':
      return <Ghost className={className} />;
    case 'website':
    default:
      return <Globe className={className} />;
  }
}
