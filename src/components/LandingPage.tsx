import { useEffect, useState } from 'react';
import { ArrowRight, QrCode, RefreshCw, Zap } from 'lucide-react';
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

const HERO_BACKGROUNDS = [
  'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1800&q=80',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1800&q=80',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1800&q=80',
];

export function LandingPage({ profile, onOpenBuilder, onSimulateTap }: LandingPageProps) {
  void onSimulateTap;
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % HERO_BACKGROUNDS.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="bg-[#eef3f8] text-[#1a2332]">
      <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 py-16 text-center sm:px-6">
        <div aria-hidden="true" className="absolute inset-0">
          {HERO_BACKGROUNDS.map((src, index) => (
            <img
              key={src}
              src={src}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                index === bgIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-[#eef3f8]/45 via-[#eef3f8]/35 to-[#eef3f8]/65" />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl">
          <h1 className="text-6xl font-extrabold tracking-tight text-[#0f172a] drop-shadow-[0_2px_10px_rgba(255,255,255,0.75)] sm:text-7xl lg:text-8xl">
            ONE PAGE FOR
            <span className="block text-[#2563eb]">WHO YOU ARE</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg font-medium leading-relaxed text-[#1e293b] drop-shadow-[0_1px_6px_rgba(255,255,255,0.85)] sm:text-xl">
            A clean page for your story, links, and contact. Share it with a tap or a code.
          </p>
          <button
            type="button"
            onClick={onOpenBuilder}
            className="mt-10 inline-flex items-center gap-2 rounded-full bg-[#0f172a] px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#0f172a]/20 hover:bg-[#1e293b] cursor-pointer"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-8 pt-8 sm:px-6">
        <div className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_rgba(22,29,43,0.08)]">
          <AboutPage profile={profile} frame />
        </div>
        <p className="mt-3 text-center text-xs text-[#8b95a5]">
          eazzzyconnect.io/{profile.handle || 'you'}
        </p>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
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

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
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
                className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-[#1b2330] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2a3444] cursor-pointer"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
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
