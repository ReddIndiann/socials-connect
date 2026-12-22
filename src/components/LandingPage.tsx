import { ArrowRight, ArrowUpRight, QrCode, RefreshCw, Star, Zap } from 'lucide-react';
import { UserProfile } from '../types';
import { AboutPage } from './PublicProfileView';

interface LandingPageProps {
  profile: UserProfile;
  onOpenBuilder: () => void;
  onSimulateTap: () => void;
}

const features = [
  {
    icon: Zap,
    color: 'bg-[#4c8dff]',
    title: 'One tap. Your page.',
    text: 'Hold a card near any phone. Your page opens. No app to install.',
  },
  {
    icon: RefreshCw,
    color: 'bg-[#3dbe7a]',
    title: 'Update it anytime.',
    text: 'Change your bio, links, or photo. The card stays the same.',
  },
  {
    icon: QrCode,
    color: 'bg-[#8b6cf6]',
    title: 'A QR code too.',
    text: 'Every page has a code for phones that cannot tap.',
  },
];

const plans = [
  {
    name: 'Free',
    price: '$0',
    note: 'Your personal page',
    items: ['Public page', 'Links and bio', 'QR code'],
  },
  {
    name: 'NFC Card',
    price: 'From GH₵ 150',
    note: 'A card that opens your page',
    items: ['Everything in Free', 'Programmed NFC card', 'Ships to you'],
    popular: true,
  },
];

const TRUST_AVATARS = [
  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1506277886164-e25aa3f4ef7f?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=120&q=80',
  'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=120&q=80',
];

export function LandingPage({ profile, onOpenBuilder, onSimulateTap }: LandingPageProps) {
  void onSimulateTap;

  return (
    <div className="bg-[#eef3f8] text-[#1a2332]">
      <section className="relative flex min-h-[76dvh] w-full flex-col justify-between overflow-hidden bg-white px-4 pb-8 pt-5 sm:min-h-[92dvh] sm:px-8 sm:pb-12 sm:pt-6">
        {/* Soft pastel radial glows */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-sky-200/45 blur-[110px]" />
          <div className="absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-amber-100/60 blur-[110px]" />
        </div>

        {/* Top Navigation */}
        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
          <a href="#" className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#0f172a]">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-[#0f172a]" />
            <span>eazzzyconnect.</span>
          </a>

          <nav className="hidden items-center gap-1 rounded-full bg-[#f1f5f9]/90 p-1 text-sm font-medium text-[#5c6778] md:flex">
            <a href="#" className="rounded-full bg-white px-4 py-1.5 text-[#0f172a] shadow-xs">
              Home
            </a>
            <a href="#features" className="rounded-full px-4 py-1.5 transition hover:text-[#0f172a]">
              Features
            </a>
            <a href="#how-it-works" className="rounded-full px-4 py-1.5 transition hover:text-[#0f172a]">
              How it works
            </a>
            <button
              type="button"
              onClick={onOpenBuilder}
              className="rounded-full px-4 py-1.5 transition hover:text-[#0f172a] cursor-pointer"
            >
              Builder
            </button>
          </nav>

          <button
            type="button"
            onClick={onOpenBuilder}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#0f172a] py-1.5 pl-4 pr-1.5 text-sm font-medium text-white transition hover:bg-[#1e293b] cursor-pointer"
          >
            <span>Get Started</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f172a]">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </button>
        </header>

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

          <div className="mt-9 flex flex-col items-center justify-center gap-5 sm:flex-row sm:gap-6">
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center gap-3 rounded-full bg-[#0f172a] py-2 pl-6 pr-2 text-sm font-semibold text-white shadow-lg shadow-[#0f172a]/15 transition hover:bg-[#1e293b] cursor-pointer"
            >
              <span>Get Started</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0f172a]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </button>

            <div className="flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {TRUST_AVATARS.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt={`Creator ${i + 1}`}
                    className="h-9 w-9 rounded-full border-2 border-white object-cover"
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
                  Trusted by 100+ creators
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-12 pt-4 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.09)]">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </div>
            <div className="rounded-full border border-slate-200/70 bg-white px-4 py-1 text-[11px] font-medium text-slate-500">
              eazzzyconnect.io/{profile.handle || 'you'}
            </div>
            <div className="w-10" />
          </div>
          <AboutPage profile={profile} frame />
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-24">
        <div className="grid gap-8 md:grid-cols-3">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex min-h-[280px] flex-col justify-center rounded-2xl bg-white p-10 shadow-sm transition-all duration-200 hover:scale-[1.03] hover:bg-gradient-to-br hover:from-white hover:to-[#dbeafe]/70 hover:shadow-md hover:ring-1 hover:ring-[#4b93f7]/30"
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

      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-24">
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
            ['01', 'Create your page', 'Add your name, photo, bio, and all the links you want people to find.'],
            ['02', 'Share the link', 'Send your URL, download your QR code, or tap it straight from an NFC card.'],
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

      <section className="bg-white py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-2xl bg-[#eef3f8] p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4b93f7]">
                Professional
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#161d2b]">
                Ready in One Tap.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#5c6778]">
                Make a strong first impression with a clean personal page and NFC card that opens
                instantly on any phone—no app required.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#3c4656]">
                <li>Works on iPhone &amp; Android</li>
                <li>Opens in under a second</li>
                <li>Built-in QR code backup</li>
                <li>One-tap save contact</li>
              </ul>
            </div>

            <div className="rounded-2xl bg-[#eef3f8] p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4b93f7]">
                Authentic
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#161d2b]">
                Your Story, Your Way.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#5c6778]">
                Bring your bio, links, portfolio, and contact details together in one place that
                looks like you.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#3c4656]">
                <li>Custom bio &amp; photo</li>
                <li>All your social &amp; work links</li>
                <li>Update anytime, live</li>
                <li>Same link &amp; card forever</li>
              </ul>
            </div>

            <div className="flex flex-col justify-between rounded-2xl bg-[#eef3f8] p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4b93f7]">
                  Simple
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#161d2b]">
                  Effortless to Share.
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#5c6778]">
                  Build your page once. Share it with a tap of your NFC card, a quick QR scan, or a
                  single link.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenBuilder}
                className="mt-8 inline-flex w-fit items-center gap-2.5 rounded-full bg-[#0f172a] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white shadow-lg shadow-[#0f172a]/15 transition hover:bg-[#1e293b] cursor-pointer"
              >
                <span>Get Started</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f172a]">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>

          <div className="mt-14 grid gap-8 rounded-2xl bg-[#eef3f8] p-10 md:grid-cols-3">
            {[
              ['1', 'Build your page', 'Add your name, photo, bio, and links in minutes.'],
              ['2', 'Pair a card or QR', 'Order a programmed NFC card or download your QR code.'],
              ['3', 'Tap & connect', 'Share your full profile with anyone in one tap.'],
            ].map(([n, title, text]) => (
              <div key={n} className="text-center">
                <p className="text-sm font-semibold text-[#4b93f7]">{n}</p>
                <h3 className="mt-2 text-lg font-semibold text-[#161d2b]">{title}</h3>
                <p className="mt-1.5 text-sm text-[#5c6778]">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[#161d2b]">
              Everything You Need to Connect
            </h2>
            <p className="mt-2 text-base text-[#5c6778]">
              Three simple tools that replace paper business cards for good
            </p>
            <div className="mt-10 grid gap-6 text-left md:grid-cols-3">
              {[
                {
                  title: 'Instant NFC Tap',
                  text: 'Tap your card on any modern smartphone to open your profile—no app or setup needed for the other person.',
                },
                {
                  title: 'Live Profile Updates',
                  text: 'Change your number, role, or links anytime in the builder. Your physical card always points to the latest version.',
                },
                {
                  title: 'QR & Direct Link',
                  text: 'Every profile comes with a clean link and downloadable QR code for older devices, resumes, and print.',
                },
              ].map((card) => (
                <div key={card.title} className="rounded-2xl bg-[#eef3f8] p-8">
                  <h3 className="text-lg font-semibold text-[#161d2b]">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5c6778]">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight text-[#161d2b]">This could be you.</h2>
          <p className="mt-2 text-base text-[#5c6778]">
            Three eazzzyconnect members putting their pages to work. Click to see them live.
          </p>
          <div className="mt-10 grid gap-6 text-left md:grid-cols-3">
            {[
              {
                name: 'Kwame Mensah',
                headline: 'Product Designer and Creator in Accra, Ghana',
                cta: 'Visit my portfolio',
                bio: 'Hey, I’m Kwame. I design products and help teams ship clear, simple experiences. Tap my card or scan my code and you are here.',
                location: 'Accra, Ghana',
                avatar:
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
              },
              {
                name: 'Ama Serwaa',
                headline: 'Brand Strategist & Founder in Kumasi',
                cta: 'Book a discovery call',
                bio: 'Helping growing businesses craft clear positioning and memorable visual identities. All my links and contact info in one tap.',
                location: 'Kumasi, Ghana',
                avatar:
                  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=240&q=80',
              },
              {
                name: 'Nadia Osei',
                headline: 'Editorial & Commercial Photographer',
                cta: 'View recent shoots',
                bio: 'Shooting portraits, campaigns, and brand stories across West Africa. Scan my code on set to grab my socials or save my number.',
                location: 'Accra, Ghana',
                avatar:
                  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80',
              },
            ].map((member) => (
              <div
                key={member.name}
                onClick={onSimulateTap}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#1a2332]">
                        {member.name}
                      </p>
                      <p className="mt-1 text-xs font-medium leading-snug text-[#5c6778]">
                        {member.headline}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex w-full items-center justify-center rounded-md bg-[#4e74aa] px-3 py-2 text-xs font-medium text-white">
                    {member.cta}
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-[#3c4656]">{member.bio}</p>

                  <div className="mt-4">
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9aa3b2]">
                      Location
                    </p>
                    <p className="mt-1 text-xs text-[#3c4656]">{member.location}</p>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3">
                  <span className="text-xs font-medium text-[#4e74aa]">Save my contact</span>
                </div>
              </div>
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
    </div>
  );
}
