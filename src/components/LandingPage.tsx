import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  CreditCard,
  Menu,
  Moon,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Star,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { EXAMPLE_PROFILES, NFC_PRODUCTS } from '../data/mockProfiles';
import { NfcProduct, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { NfcCardPreview } from './NfcCardPreview';
import { AboutPage } from './PublicProfileView';

interface LandingPageProps {
  profile: UserProfile;
  products?: NfcProduct[];
  disabledProductIds?: string[];
  deliveryNote?: string;
  isSignedIn?: boolean;
  onOpenBuilder: () => void;
  onLogin?: () => void;
  onOrderCard?: (cardId?: string) => void;
  onOpenSupport?: () => void;
  onSimulateTap: () => void;
  onPreviewMember?: (member: UserProfile) => void;
}

const features = [
  {
    icon: Zap,
    color: 'bg-[#4c8dff]',
    title: 'One tap. Your page.',
    text: 'Hold a card near any phone. Your page opens instantly in the browser. No app to install.',
  },
  {
    icon: RefreshCw,
    color: 'bg-[#3dbe7a]',
    title: 'Update it anytime.',
    text: 'Change your bio, phone, links, or theme anytime. Your physical card stays the same forever.',
  },
  {
    icon: QrCode,
    color: 'bg-[#8b6cf6]',
    title: 'Built-in QR backup.',
    text: 'Every card and page includes a crisp QR code for older phones or sharing on slides and print.',
  },
];

const TRUST_AVATARS = [
  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1506277886164-e25aa3f4ef7f?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=120&q=80',
];

const TEAM_INDUSTRIES = [
  'Real Estate Agencies',
  'Creative & Tech Studios',
  'Sales & BD Teams',
  'Healthcare & Clinics',
  'Consultants & Law Firms',
  'Events & Hospitality',
];

export function LandingPage({
  profile,
  products = NFC_PRODUCTS,
  disabledProductIds = [],
  deliveryNote,
  isSignedIn = false,
  onOpenBuilder,
  onLogin,
  onOrderCard,
  onOpenSupport,
  onSimulateTap,
  onPreviewMember,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [previewTheme, setPreviewTheme] = useState<'minimal' | 'midnight'>('minimal');

  const faqItems = [
    {
      q: 'Does it work on both iPhone and Android?',
      a: 'Yes. All modern iPhones (iPhone XS and newer) and almost all Android phones support native NFC tapping out of the box. For older phones or when NFC is turned off, every card also includes a scannable QR code backup — no app is ever required for the person you meet.',
    },
    {
      q: 'How do payment and delivery work?',
      a:
        deliveryNote ||
        'No upfront payment is needed — place your order with your live card preview, our team confirms your details and prints/programs your card, and you pay on delivery via Cash or Mobile Money (MoMo).',
    },
    {
      q: 'Can I update my details after my card is printed?',
      a: 'Yes, anytime. Your card links dynamically to your online eazzzyconnect page, so updating your phone number, title, bio, theme, or social links reflects immediately without ever reprinting your card.',
    },
    {
      q: 'What happens if I lose my NFC card?',
      a: 'Your personal information is never hardcoded onto the card. You can pause your public page in one toggle from your Profile Builder ("Lost Card Protection") and order a replacement card linked to your existing handle.',
    },
    {
      q: 'Can I customize the card with my logo and name?',
      a: 'Absolutely. Pick our Custom Card with Logo option in the builder to choose between Name + Logo, Logo Only, or Name Only, upload your brand mark, and preview both the front and QR back of your card live before ordering.',
    },
    {
      q: 'Do I have to pay a monthly subscription?',
      a: 'No monthly fee is required to keep your digital page live. Build your page for free and only pay a one-time price when you order a physical NFC card.',
    },
  ];

  const handleOrder = (cardId?: string) => {
    setMobileMenuOpen(false);
    if (onOrderCard) {
      onOrderCard(cardId);
    } else {
      onOpenBuilder();
    }
  };

  return (
    <div className="bg-[#eef3f8] text-[#1a2332]">
      <section className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-white px-4 pb-8 pt-5 sm:px-8 sm:pb-12 sm:pt-6">
        {/* Soft pastel radial glows */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-sky-200/45 blur-[110px]" />
          <div className="absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-amber-100/60 blur-[110px]" />
        </div>

        {/* Top Navigation */}
        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <a href="#" aria-label="eazzzyconnect home">
            <BrandLogo variant="black" size="md" />
          </a>

          <nav className="hidden items-center gap-1 rounded-full bg-[#f1f5f9]/90 p-1 text-sm font-medium text-[#5c6778] md:flex">
            <a href="#" className="rounded-full bg-white px-4 py-1.5 text-[#0f172a] shadow-xs">
              Home
            </a>
            <a href="#cards" className="rounded-full px-4 py-1.5 transition hover:text-[#0f172a]">
              NFC Cards
            </a>
            <a href="#features" className="rounded-full px-4 py-1.5 transition hover:text-[#0f172a]">
              Features
            </a>
            <a href="#teams" className="rounded-full px-4 py-1.5 transition hover:text-[#0f172a]">
              Teams
            </a>
            <a href="#faq" className="rounded-full px-4 py-1.5 transition hover:text-[#0f172a]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {!isSignedIn && onLogin && (
              <button
                type="button"
                onClick={onLogin}
                className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-[#5c6778] transition hover:text-[#0f172a] sm:inline-flex cursor-pointer"
              >
                Log in
              </button>
            )}
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center gap-2.5 rounded-full bg-[#0f172a] py-1.5 pl-4 pr-1.5 text-sm font-medium text-white transition hover:bg-[#1e293b] cursor-pointer"
            >
              <span>{isSignedIn ? 'My Page' : 'Get Started'}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f172a]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0f172a] md:hidden cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="relative z-20 mx-auto mt-3 w-full max-w-6xl rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-lg backdrop-blur-md md:hidden">
            <div className="flex flex-col gap-1 text-sm font-medium text-[#0f172a]">
              <a
                href="#cards"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-slate-50"
              >
                NFC Cards &amp; Pricing
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-slate-50"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-slate-50"
              >
                How it works
              </a>
              <a
                href="#teams"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-slate-50"
              >
                For Teams
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-slate-50"
              >
                FAQ
              </a>
              <div className="mt-2 flex gap-2 border-t border-slate-100 pt-3">
                {!isSignedIn && onLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogin();
                    }}
                    className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-[#0f172a] cursor-pointer"
                  >
                    Log in
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOrder()}
                  className="flex-1 rounded-xl bg-[#0f172a] py-2.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Order NFC Card
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Hero Centerpiece */}
        <div className="relative z-10 mx-auto my-auto max-w-4xl py-8 text-center sm:py-16">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-[#0f172a] sm:text-6xl lg:text-7xl">
            One clean page for
            <span className="mt-1 block">who you are</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#5c6778] sm:mt-6 sm:text-lg">
            Share your story, links, and contact details in a single tap or QR scan. No app to
            install—just your page, always up to date.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5">
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center gap-3 rounded-full bg-[#0f172a] py-2 pl-6 pr-2 text-sm font-semibold text-white shadow-lg shadow-[#0f172a]/15 transition hover:bg-[#1e293b] cursor-pointer"
            >
              <span>{isSignedIn ? 'Open My Builder' : 'Create Free Page'}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0f172a]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </button>

            <a
              href="#cards"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0f172a] shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <CreditCard className="h-4 w-4 text-[#2563eb]" />
              <span>View NFC Cards</span>
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {TRUST_AVATARS.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt={`Creator ${i + 1}`}
                    className="h-8 w-8 rounded-full border-2 border-white object-cover"
                  />
                ))}
              </div>
              <div className="text-left">
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#5c6778]">
                  Trusted by 100+ creators &amp; professionals
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Browser Frame Preview */}
      <section className="mx-auto max-w-5xl px-4 pb-12 pt-4 sm:px-6">
        <div
          className={`overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(15,23,42,0.09)] transition-colors duration-200 ${
            previewTheme === 'midnight'
              ? 'border-zinc-800 bg-zinc-950'
              : 'border-slate-200/80 bg-white'
          }`}
        >
          <div
            className={`flex items-center justify-between gap-2 border-b px-4 py-3 sm:px-5 transition-colors duration-200 ${
              previewTheme === 'midnight'
                ? 'border-white/10 bg-zinc-900/90'
                : 'border-slate-100 bg-slate-50/80'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </div>

            <div
              className={`truncate rounded-full border px-3.5 py-1 text-[11px] font-medium transition-colors duration-200 sm:px-4 ${
                previewTheme === 'midnight'
                  ? 'border-white/10 bg-zinc-950 text-zinc-400'
                  : 'border-slate-200/70 bg-white text-slate-500'
              }`}
            >
              eazzzyconnect.com/{profile.handle || 'you'}
            </div>

            <div
              role="group"
              aria-label="Preview theme"
              className={`inline-flex shrink-0 items-center rounded-full border p-0.5 text-[11px] font-semibold transition-colors duration-200 ${
                previewTheme === 'midnight'
                  ? 'border-white/10 bg-zinc-950'
                  : 'border-slate-200/80 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => setPreviewTheme('minimal')}
                aria-pressed={previewTheme === 'minimal'}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition cursor-pointer ${
                  previewTheme === 'minimal'
                    ? 'bg-[#0f172a] text-white shadow-2xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Sun className="h-3 w-3" />
                <span className="hidden sm:inline">Light</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTheme('midnight')}
                aria-pressed={previewTheme === 'midnight'}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition cursor-pointer ${
                  previewTheme === 'midnight'
                    ? 'bg-white text-[#0f172a] shadow-2xs'
                    : 'text-slate-500 hover:text-[#0f172a]'
                }`}
              >
                <Moon className="h-3 w-3" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>
          </div>
          <AboutPage
            profile={{ ...profile, photoLayout: 'small-circle', theme: previewTheme }}
            frame
            previewOnly
          />
        </div>
      </section>

      {/* Physical NFC Cards & Pricing Showcase */}
      <section id="cards" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-24">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2563eb]">
            Smart NFC Cards
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#161d2b] sm:text-4xl">
            Pick your finish. Tap anywhere.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-[#5c6778]">
            One-time card price with no monthly subscription. Every card comes pre-programmed with
            your link and a QR code backup.
          </p>
        </div>

        <div className="mt-12 grid gap-7 md:grid-cols-3">
          {products.map((product) => {
            const outOfStock = disabledProductIds.includes(product.id);
            const isPopular = product.id === 'plain-black';
            const isCustom = product.id === 'custom-logo';
            const bullets = isCustom
              ? [
                  'Choose Name + Logo, Logo Only, or Name Only',
                  'Live front & QR back preview before ordering',
                  'Pre-programmed NFC chip + QR backup',
                ]
              : [
                  'Durable waterproof matte PVC finish',
                  'Pre-programmed NFC chip + QR code backup',
                  'Update your digital page anytime for free',
                ];

            return (
              <div
                key={product.id}
                className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
                  isPopular
                    ? 'border-[#0f172a] ring-1 ring-[#0f172a]/10'
                    : 'border-slate-200/80'
                }`}
              >
                <div>
                  <div className="mb-5">
                    <NfcCardPreview
                      cardId={product.id}
                      printStyle={isCustom ? 'name-and-logo' : 'name-only'}
                      printName={isCustom ? 'Studio Accra' : 'Kwame Mensah'}
                      printTitle={isCustom ? 'Founder · Creative Agency' : 'Product Designer'}
                      handle={isCustom ? 'studioaccra' : 'kwamemensah'}
                      allowFlip
                      compact
                    />
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-[#0f172a]">{product.name}</h3>
                        {product.badge && !outOfStock && (
                          <span className="rounded-full bg-[#0f172a] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            {product.badge}
                          </span>
                        )}
                        {outOfStock && (
                          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            Out of stock
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#5c6778]">{product.tagline}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-baseline gap-2 border-y border-slate-100 py-3.5">
                    <span className="font-display text-2xl font-bold tracking-tight text-[#0f172a]">
                      {product.price}
                    </span>
                    <span className="text-xs text-slate-500">one-time · Pay on delivery</span>
                  </div>

                  <ul className="mt-4 space-y-2 text-xs text-[#475569]">
                    {bullets.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => handleOrder(product.id)}
                  className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition ${
                    outOfStock
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : isPopular || isCustom
                        ? 'bg-[#0f172a] text-white hover:bg-[#1e293b] cursor-pointer'
                        : 'border border-slate-200 bg-white text-[#0f172a] hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <span>
                    {outOfStock
                      ? 'Currently Restocking'
                      : isCustom
                        ? 'Customize & Order'
                        : 'Order This Card'}
                  </span>
                  {!outOfStock && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-center text-xs text-[#5c6778]">
          {deliveryNote ||
            'No payment needed now — our team confirms your order and you pay on delivery (Cash or MoMo).'}
        </p>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
        <div className="grid gap-8 md:grid-cols-3">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex min-h-[260px] flex-col justify-center rounded-2xl bg-white p-9 shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-gradient-to-br hover:from-white hover:to-[#dbeafe]/70 hover:shadow-md hover:ring-1 hover:ring-[#4b93f7]/30"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-white ${item.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-6 text-xl font-semibold text-[#161d2b]">{item.title}</h2>
                <p className="mt-3 text-base leading-relaxed text-[#5c6778]">{item.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2563eb]">
            How it works
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#161d2b] sm:text-4xl">
            Simple to set up.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-base text-[#5c6778]">
            Go from zero to a live, shareable page in under two minutes.
          </p>
        </div>

        <div className="mt-14 grid gap-8 md:grid-cols-3">
          {[
            ['01', 'Create your page', 'Add your name, photo, bio, theme, and all the links you want people to find.'],
            ['02', 'Tap or scan anywhere', 'Share your URL, download your QR code, or tap straight from your NFC card.'],
            ['03', 'Keep it current', 'Update your details anytime. Your link and physical card stay the same forever.'],
          ].map(([n, title, text]) => (
            <div
              key={n}
              className="relative overflow-hidden rounded-2xl bg-white p-10 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-6 top-4 text-6xl font-extrabold tracking-tighter text-[#eef3f8]"
              >
                {n}
              </span>
              <h3 className="relative mt-2 text-xl font-semibold text-[#161d2b]">{title}</h3>
              <p className="relative mt-3 text-base leading-relaxed text-[#5c6778]">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Member Showcase */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight text-[#161d2b]">This could be you.</h2>
          <p className="mt-2 text-base text-[#5c6778]">
            Three eazzzyconnect members putting their pages to work. Click any card to preview their
            live page.
          </p>
          <div className="mt-10 grid gap-6 text-left md:grid-cols-3">
            {EXAMPLE_PROFILES.map((member) => (
              <button
                key={member.handle}
                type="button"
                onClick={() => {
                  if (onPreviewMember) {
                    onPreviewMember(member);
                  } else {
                    onSimulateTap();
                  }
                }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <img
                      src={member.avatarUrl}
                      alt={member.displayName}
                      className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-[#eef3f8] shadow-xs"
                    />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#1a2332]">
                        {member.displayName}
                      </p>
                      <p className="mt-1 text-xs font-medium leading-snug text-[#5c6778]">
                        {member.headline}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex w-full items-center justify-center rounded-md bg-[#4e74aa] px-3 py-2 text-xs font-medium text-white">
                    {member.spotlightLabel || 'Visit my website'}
                  </div>

                  <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-[#3c4656]">
                    {member.bio}
                  </p>

                  <div className="mt-4">
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9aa3b2]">
                      Location
                    </p>
                    <p className="mt-1 text-xs text-[#3c4656]">{member.location}</p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs font-medium text-[#4e74aa]">Preview live page</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#4e74aa]" />
                </div>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenBuilder}
            className="mt-10 inline-flex items-center gap-2 rounded-full bg-[#1b2330] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2a3444] cursor-pointer"
          >
            Build your page
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* For Teams & Businesses */}
      <section id="teams" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-[#0f172a] p-8 text-white shadow-[0_24px_70px_rgba(15,23,42,0.18)] sm:p-12 lg:p-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-sky-500/20 blur-[90px]" />
            <div className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-indigo-500/15 blur-[90px]" />
          </div>

          <div className="relative z-10 grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200">
                <Building2 className="h-3.5 w-3.5" />
                <span>For Teams &amp; Businesses</span>
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Consistent, smart NFC cards for your whole team.
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Equip your sales reps, agents, and executives with custom-branded NFC cards. Our
                team sets up profiles for your staff, prints your company logo cleanly, and offers
                volume discounts for 5+ cards.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {TEAM_INDUSTRIES.map((industry) => (
                  <span
                    key={industry}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200"
                  >
                    {industry}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => (onOpenSupport ? onOpenSupport() : handleOrder('custom-logo'))}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0f172a] transition hover:bg-slate-100 cursor-pointer"
                >
                  <span>Request Team Quote</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleOrder('custom-logo')}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 cursor-pointer"
                >
                  <span>Design Custom Card</span>
                </button>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-5">
              {[
                {
                  icon: Users,
                  title: 'Concierge Onboarding',
                  desc: 'Send us your staff list and logo — we pre-build and link every card before delivery.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Lost-Card Protection',
                  desc: 'Pause any misplaced card immediately from the dashboard without exposing data.',
                },
                {
                  icon: RefreshCw,
                  title: 'Zero Reprints',
                  desc: 'Role changes or new numbers update live online in seconds across every card.',
                },
                {
                  icon: CreditCard,
                  title: 'Bulk Pricing',
                  desc: 'Discounted per-card rates for teams of 5, 10, or 50+ with branded packaging.',
                },
              ].map((perk) => {
                const Icon = perk.icon;
                return (
                  <div
                    key={perk.title}
                    className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs"
                  >
                    <Icon className="h-5 w-5 text-sky-300" />
                    <h3 className="mt-3 text-sm font-semibold text-white">{perk.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{perk.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6 sm:pb-24">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2563eb]">FAQ</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#161d2b] sm:text-4xl">
            Common questions
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#5c6778] sm:text-base">
            Everything you need to know about NFC compatibility, custom printing, and delivery.
          </p>
        </div>

        <div className="mt-10 divide-y divide-slate-200/80 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          {faqItems.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-slate-50/70 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#0f172a] sm:text-base">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#0f172a]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-[#5c6778]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
