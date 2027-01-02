import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CreditCard,
  Menu,
  Moon,
  Palette,
  QrCode,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Wifi,
  X,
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

const TEAM_INDUSTRIES = [
  'Real Estate & Agencies',
  'Sales Teams',
  'Creative & Tech Studios',
  'Clinics & Healthcare',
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
  const [scrolled, setScrolled] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [previewTheme, setPreviewTheme] = useState<'minimal' | 'midnight'>('minimal');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    <div className="bg-white text-[#0f172a]">
      {/* Fixed Transparent-to-Glass Navigation */}
      <header
        className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
          scrolled || mobileMenuOpen
            ? 'border-b border-white/10 bg-[#09090b]/90 backdrop-blur-md'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
          <a href="#" aria-label="eazzzyconnect home">
            <BrandLogo variant="white" size="md" />
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-white/75 md:flex">
            <a href="#cards" className="transition hover:text-white">
              Cards
            </a>
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#teams" className="transition hover:text-white">
              Business
            </a>
            <a href="#how-it-works" className="transition hover:text-white">
              How it works
            </a>
            <a href="#faq" className="transition hover:text-white">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {!isSignedIn && onLogin && (
              <button
                type="button"
                onClick={onLogin}
                className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-white/80 transition hover:text-white sm:inline-flex cursor-pointer"
              >
                Log in
              </button>
            )}
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#09090b] transition hover:bg-zinc-200 sm:px-5 sm:py-2.5 sm:text-sm cursor-pointer"
            >
              <span>{isSignedIn ? 'My Page' : 'Get Started'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white md:hidden cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#09090b]/95 px-4 pb-5 pt-3 backdrop-blur-md md:hidden">
            <div className="flex flex-col gap-1 text-sm font-medium text-white/85">
              {[
                ['#cards', 'Cards & Pricing'],
                ['#features', 'Features'],
                ['#teams', 'For Business'],
                ['#how-it-works', 'How it works'],
                ['#faq', 'FAQ'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 transition hover:bg-white/5 hover:text-white"
                >
                  {label}
                </a>
              ))}
              <div className="mt-3 flex gap-2 border-t border-white/10 pt-3">
                {!isSignedIn && onLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogin();
                    }}
                    className="flex-1 rounded-full border border-white/20 py-2.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Log in
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOrder()}
                  className="flex-1 rounded-full bg-white py-2.5 text-xs font-semibold text-[#09090b] cursor-pointer"
                >
                  Order NFC Card
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* SECTION 1: Full-Screen Dark Editorial Hero */}
      <section className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#09090b] px-4 pb-20 pt-28 text-white sm:px-6">
        {/* Ambient center glow */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/2 top-1/2 h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/12 blur-[150px]" />
          <div className="absolute -bottom-24 -right-24 h-[460px] w-[460px] rounded-full bg-gradient-to-tr from-sky-500/20 via-indigo-500/20 to-purple-500/15 blur-[110px]" />
        </div>

        {/* Floating Matte Black NFC Card anchored at bottom-right (desktop & tablet) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-12 z-0 hidden w-[300px] -rotate-12 opacity-90 sm:block md:-bottom-8 md:-right-8 md:w-[370px] lg:-right-6 lg:bottom-6 lg:w-[430px]"
        >
          <div className="drop-shadow-[0_32px_64px_rgba(0,0,0,0.75)]">
            <NfcCardPreview
              cardId="plain-black"
              printStyle="name-only"
              printName="Kwame Mensah"
              printTitle="Product Designer · Accra"
              handle="kwamemensah"
              allowFlip={false}
            />
          </div>
        </div>

        {/* Centered Hero Content */}
        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <h1 className="font-display text-5xl font-bold leading-[1.03] tracking-[-0.035em] text-white sm:text-6xl lg:text-[76px]">
            Meet once.
            <span className="mt-1.5 block text-white/95">Stay connected.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg">
            Share your digital profile, phone number, and social links the moment your card meets
            any smartphone — zero apps, zero reprints.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:gap-4">
            <button
              type="button"
              onClick={() => handleOrder('plain-black')}
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-white px-9 text-sm font-semibold text-[#09090b] transition-all duration-200 hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(255,255,255,0.22)] sm:w-auto sm:text-base cursor-pointer"
            >
              <span>Order Your Card</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-9 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/10 sm:w-auto sm:text-base cursor-pointer"
            >
              <span>{isSignedIn ? 'Open My Page' : 'Create Free Page'}</span>
            </button>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-zinc-300" />
              iPhone &amp; Android ready
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-zinc-300" />
              Built-in QR backup
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-zinc-300" />
              Pay on delivery
            </span>
          </div>
        </div>
      </section>

      {/* SECTION 2: 3-Column Feature Showcase with Floating Card Centerpiece */}
      <section id="features" className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#09090b] sm:text-5xl">
              Built for how you actually network.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-base text-zinc-500">
              From quick introductions to packed events, your entire digital presence lives behind
              one clean card.
            </p>
          </div>

          <div className="mt-16 grid items-center gap-12 md:mt-20 md:grid-cols-3 md:gap-8">
            {/* Left column (right-aligned on md+) */}
            <div className="space-y-10 md:space-y-12">
              <div className="md:text-right">
                <div className="flex items-center gap-3 md:flex-row-reverse">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#09090b]">
                    <Wifi className="h-5 w-5 rotate-90" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#09090b]">Tap to share</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-500 sm:text-base">
                  Hold your card near any smartphone. Your digital page opens right in their browser
                  — zero app downloads for either side.
                </p>
              </div>

              <div className="md:text-right">
                <div className="flex items-center gap-3 md:flex-row-reverse">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#09090b]">
                    <Palette className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#09090b]">Fully customizable</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-500 sm:text-base">
                  Add your photo, bio, links, vCard download, contact exchange form, and choose from
                  8 curated page themes.
                </p>
              </div>
            </div>

            {/* Center floating card visual */}
            <div className="flex flex-col items-center justify-center py-2">
              <div className="animate-float-slow w-full max-w-[300px]">
                <NfcCardPreview
                  cardId="plain-white"
                  printStyle="name-only"
                  printName={profile.displayName || 'Kwame Mensah'}
                  printTitle={profile.headline ? profile.headline.slice(0, 34) : 'Product Designer'}
                  handle={profile.handle || 'kwamemensah'}
                  allowFlip
                  compact
                />
              </div>
            </div>

            {/* Right column */}
            <div className="space-y-10 md:space-y-12">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#09090b]">
                    <RefreshCw className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#09090b]">Always up to date</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-500 sm:text-base">
                  New phone number, role, or website? Update your page in seconds — your physical
                  NFC card never needs reprinting.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#09090b]">
                    <QrCode className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#09090b]">QR &amp; lost-card safety</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-500 sm:text-base">
                  Every card carries a scannable QR backup, and you can pause your public page in
                  one click if your card is ever misplaced.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Choose Your Style (Dark Studio Product Cards) */}
      <section id="cards" className="bg-[#f5f5f7] py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#09090b] sm:text-5xl">
              Pick your card
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-base text-zinc-500">
              Clean matte finishes built for everyday pockets — one-time price, zero monthly fees,
              pay on delivery.
            </p>
          </div>

          <div className="mt-14 grid gap-7 md:grid-cols-3">
            {products.map((product) => {
              const outOfStock = disabledProductIds.includes(product.id);
              const isCustom = product.id === 'custom-logo';
              const isPopular = product.id === 'plain-black';

              return (
                <div
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-black/[0.06] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                >
                  {/* Dark studio showcase stage */}
                  <div className="relative bg-[#16161a] px-6 py-8 sm:px-7 sm:py-9">
                    {product.badge && !outOfStock && (
                      <span className="absolute right-4 top-4 z-20 rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                        {product.badge}
                      </span>
                    )}
                    {outOfStock && (
                      <span className="absolute right-4 top-4 z-20 rounded-full bg-zinc-800 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                        Out of stock
                      </span>
                    )}
                    <div className="transition-transform duration-500 group-hover:scale-[1.03]">
                      <NfcCardPreview
                        cardId={product.id}
                        printStyle={isCustom ? 'name-and-logo' : 'name-only'}
                        printName={isCustom ? 'Studio Accra' : 'Kwame Mensah'}
                        printTitle={isCustom ? 'Founder · Brand Studio' : 'Product Designer'}
                        handle={isCustom ? 'studioaccra' : 'kwamemensah'}
                        allowFlip={false}
                        compact
                      />
                    </div>
                  </div>

                  {/* Card details */}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-xl font-bold text-[#09090b]">
                          {product.name}
                        </h3>
                        <span className="font-mono-tech text-base font-bold text-[#09090b]">
                          {product.price}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-500">
                        {product.tagline}
                      </p>
                      <p className="mt-3 text-xs font-medium text-zinc-400">
                        {product.material} · NFC + QR backup
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => handleOrder(product.id)}
                      className={`mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition ${
                        outOfStock
                          ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                          : isPopular || isCustom
                            ? 'bg-[#09090b] text-white hover:bg-zinc-800 cursor-pointer'
                            : 'border border-zinc-200 bg-white text-[#09090b] hover:bg-zinc-50 cursor-pointer'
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
                </div>
              );
            })}
          </div>

          <p className="mt-7 text-center text-xs text-zinc-500">
            {deliveryNote ||
              'No upfront payment needed — our team confirms your order and you pay on delivery (Cash or MoMo).'}
          </p>
        </div>
      </section>

      {/* SECTION 4: Live Interactive Digital Page Preview (Light / Dark Toggle) */}
      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Live Digital Profile
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#09090b] sm:text-4xl">
              See what opens when they tap.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-zinc-500 sm:text-base">
              Clean, fast, and tailored to your style. Toggle Light and Dark mode below.
            </p>
          </div>

          <div
            className={`overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(15,23,42,0.09)] transition-colors duration-200 ${
              previewTheme === 'midnight'
                ? 'border-zinc-800 bg-zinc-950'
                : 'border-slate-200/80 bg-white'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 border-b px-4 py-3 transition-colors duration-200 sm:px-5 ${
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
                      ? 'bg-[#09090b] text-white shadow-2xs'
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
                      ? 'bg-white text-[#09090b] shadow-2xs'
                      : 'text-slate-500 hover:text-[#09090b]'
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
        </div>
      </section>

      {/* SECTION 5: Full-Bleed Dark Business / Teams Band */}
      <section id="teams" className="bg-[#09090b] py-20 text-white sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
              For Teams &amp; Businesses
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Roll out smart cards across your entire company.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-zinc-400">
              Send us your team roster and logo — we set up every profile, print your branded cards,
              and deliver them ready to tap from day one.
            </p>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row">
              <button
                type="button"
                onClick={() => (onOpenSupport ? onOpenSupport() : handleOrder('custom-logo'))}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#09090b] transition hover:bg-zinc-200 cursor-pointer"
              >
                <span>Request Team Quote</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleOrder('custom-logo')}
                className="inline-flex h-12 items-center justify-center rounded-full border border-white/20 px-7 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/5 cursor-pointer"
              >
                Design Custom Card
              </button>
            </div>
          </div>

          <div>
            <ul className="space-y-4">
              {[
                'Concierge onboarding — we pre-configure profiles for your team',
                'Instant Lost-Card Pause protection when a card goes missing',
                'Consistent brand logo printing & matching digital themes',
                'Volume discounts for 5, 10, or 50+ cards with priority support',
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm text-zinc-200 sm:text-base">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-sky-400">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <p className="mt-8 text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Popular with
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {TEAM_INDUSTRIES.map((industry) => (
                <span
                  key={industry}
                  className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white/80"
                >
                  {industry}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: How It Works (Connected 3-Circle Timeline) */}
      <section id="how-it-works" className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#09090b] sm:text-5xl">
              How it works
            </h2>
            <p className="mx-auto mt-4 max-w-md text-base text-zinc-500">
              From setting up your page to your first contactless tap in three simple steps.
            </p>
          </div>

          <div className="relative mt-14 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-8">
            <div
              aria-hidden="true"
              className="absolute left-[16.66%] right-[16.66%] top-11 hidden h-px bg-zinc-200 md:block"
            />
            {[
              {
                step: 'Step 01',
                icon: CreditCard,
                title: 'Pick your card',
                text: 'Choose Plain White, Matte Black, or Custom Brand with your logo & name printed cleanly.',
              },
              {
                step: 'Step 02',
                icon: SlidersHorizontal,
                title: 'Set up your page',
                text: 'Add your photo, bio, links, vCard contact button, and favorite theme in under two minutes.',
              },
              {
                step: 'Step 03',
                icon: Wifi,
                title: 'Tap & share',
                text: 'Tap your card on any iPhone or Android (or scan the QR back) to share everything instantly.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="relative text-center">
                  <div className="relative z-10 mx-auto flex h-22 w-22 items-center justify-center rounded-full bg-[#09090b] text-white shadow-md">
                    <Icon className={`h-7 w-7 ${item.icon === Wifi ? 'rotate-90' : ''}`} />
                  </div>
                  <span className="mt-5 block text-xs font-semibold uppercase tracking-widest text-sky-600">
                    {item.step}
                  </span>
                  <h3 className="mt-2 text-xl font-semibold text-[#09090b]">{item.title}</h3>
                  <p className="mx-auto mt-2.5 max-w-xs text-sm leading-relaxed text-zinc-500 sm:text-base">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 7: Interactive Member Examples */}
      <section className="bg-[#f5f5f7] py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#09090b] sm:text-4xl">
            This could be you.
          </h2>
          <p className="mt-3 text-base text-zinc-500">
            Click any member card below to preview their live eazzzyconnect page.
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
                className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <img
                      src={member.avatarUrl}
                      alt={member.displayName}
                      className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-[#f5f5f7]"
                    />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#09090b]">
                        {member.displayName}
                      </p>
                      <p className="mt-1 text-xs font-medium leading-snug text-zinc-500">
                        {member.headline}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                    {member.bio}
                  </p>

                  <div className="mt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                      Location
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">{member.location}</p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <span className="text-xs font-semibold text-[#09090b]">Preview live page</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: FAQ Accordion */}
      <section id="faq" className="bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#09090b] sm:text-4xl">
              Frequently asked questions
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-zinc-500 sm:text-base">
              Everything you need to know about NFC cards, compatibility, and pay-on-delivery.
            </p>
          </div>

          <div className="mt-10 divide-y divide-zinc-200/80 overflow-hidden rounded-3xl border border-zinc-200/80 bg-white">
            {faqItems.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-zinc-50/70 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[#09090b] sm:text-base">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#09090b]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-zinc-500">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 9: Dark Closing CTA Banner with Ghost Cards */}
      <section className="relative overflow-hidden border-t border-white/10 bg-[#09090b] py-20 text-white sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/2 hidden w-72 -translate-y-1/2 -rotate-12 opacity-15 lg:block"
        >
          <NfcCardPreview cardId="plain-white" allowFlip={false} compact />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 hidden w-72 -translate-y-1/2 rotate-12 opacity-15 lg:block"
        >
          <NfcCardPreview cardId="custom-logo" allowFlip={false} compact />
        </div>

        <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
          <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-medium text-zinc-300">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            <span>No monthly subscription · Pay on delivery</span>
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Make every introduction effortless.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-zinc-400">
            Create your free eazzzyconnect page in two minutes or order your custom NFC card today.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <button
              type="button"
              onClick={() => handleOrder('plain-black')}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-8 text-sm font-semibold text-[#09090b] transition hover:bg-zinc-200 sm:w-auto cursor-pointer"
            >
              <span>Order Your Card</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/20 px-8 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/5 sm:w-auto cursor-pointer"
            >
              {isSignedIn ? 'Go to My Page' : 'Create Free Page'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
