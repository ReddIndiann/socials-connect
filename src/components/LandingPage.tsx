import { motion } from 'framer-motion';
import {
  ArrowRight,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
  Zap,
} from 'lucide-react';
import { UserProfile } from '../types';
import { PhonePreview } from './PhonePreview';

interface LandingPageProps {
  profile: UserProfile;
  onOpenBuilder: () => void;
  onSimulateTap: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const STAGGER = 0.12;

const features = [
  {
    icon: Zap,
    title: 'Instant NFC Tap',
    description:
      'Hold your card near any iPhone or Android. Your profile opens in under a second—no app required.',
  },
  {
    icon: RefreshCw,
    title: 'Update Anytime',
    description:
      'Change your phone number, socials, or bio in the builder. Your physical card updates live.',
  },
  {
    icon: QrCode,
    title: 'Built-in QR Backup',
    description:
      'Every profile includes a downloadable high-res QR code for older devices or print.',
  },
  {
    icon: ShieldCheck,
    title: 'One-Tap Save Contact',
    description:
      'Visitors save your name, numbers, and links straight to their phone contacts.',
  },
];

export function LandingPage({
  profile,
  onOpenBuilder,
  onSimulateTap,
}: LandingPageProps) {
  return (
    <div className="bg-[#FAFAFA] text-zinc-950 overflow-hidden">
      {/* Soft background gradient for depth */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-50/40 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-zinc-100/60 rounded-full blur-[120px]" />
      </div>

      {/* Hero Section — fits within one viewport height */}
      <section className="mx-auto max-w-6xl px-4 min-h-[100dvh] sm:px-6 flex flex-col justify-center pt-10 sm:pt-16 pb-6 sm:pb-12">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="lg:col-span-7"
          >
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
              NFC digital business cards
            </p>
            <h1 className="mt-4 font-display text-5xl font-bold tracking-tighter text-zinc-950 leading-none sm:text-6xl lg:text-7xl text-balance">
              Share your world with{' '}
              <span className="text-emerald-600">one tap.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              Build a clean digital profile for your socials, portfolio, and
              contact info. Pair it with a custom NFC card or QR code and
              connect effortlessly—no app required.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenBuilder}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/5 transition-all duration-200 hover:bg-zinc-800 hover:shadow-lg hover:shadow-black/10 active:scale-[0.97] cursor-pointer"
              >
                Build Your Profile
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onSimulateTap}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-6 py-3.5 text-sm font-semibold text-zinc-900 shadow-sm transition-all duration-200 hover:bg-zinc-50 hover:border-zinc-300 active:scale-[0.97] cursor-pointer"
              >
                <Wifi className="h-4 w-4 rotate-90 text-emerald-500" />
                Preview Live Tap
              </button>
            </div>

            {/* Trust / Quick Stats */}
            <div className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-zinc-200 pt-8">
              <div>
                <p className="font-display text-xl font-bold tracking-tight text-zinc-950">0.3s</p>
                <p className="text-xs text-zinc-500">Tap-to-open</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold tracking-tight text-zinc-950">0 Apps</p>
                <p className="text-xs text-zinc-500">iOS &amp; Android</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold tracking-tight text-zinc-950">Live</p>
                <p className="text-xs text-zinc-500">Instant edits</p>
              </div>
            </div>
          </motion.div>

          {/* Right Preview */}
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: STAGGER, ease: EASE }}
            className="lg:col-span-5 flex flex-col items-center"
            style={{ perspective: 1200 }}
          >
            <motion.div
              animate={{ rotateY: [-10, 10, -10], rotateX: [3, -3, 3] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-full max-w-[280px] sm:max-w-[300px]"
            >
              <PhonePreview profile={profile} compact />
            </motion.div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: STAGGER * 3, ease: EASE }}
              className="mt-6 text-xs text-zinc-500 text-center"
            >
              Your profile on any phone, no install needed
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Scroll-Reveal Feature Stack */}
      <section className="border-t border-zinc-200/60 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
              Why EazzzyConnect
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Designed to be effortless.
            </h2>
          </div>

          <div className="mt-14 space-y-12 sm:space-y-16">
            {features.map((item, index) => {
              const Icon = item.icon;
              const isRight = index % 2 === 1;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 28, scale: 0.97 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: false, amount: 0.5 }}
                  transition={{ duration: 0.65, ease: EASE }}
                  className={`group w-full md:w-[58%] ${
                    isRight ? 'md:ml-auto' : 'md:mr-auto'
                  } rounded-3xl border border-zinc-200/80 bg-[#FAFAFA] p-7 sm:p-10 transition-colors duration-500 ease-out hover:border-zinc-950 hover:bg-zinc-950 hover:shadow-md`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-zinc-200/80 text-zinc-950 shadow-sm transition-colors duration-500 ease-out group-hover:border-zinc-800 group-hover:bg-zinc-900">
                    <Icon className="h-5 w-5 text-[#00E58B]" />
                  </div>
                  <h3 className="mt-6 font-display text-xl sm:text-2xl font-bold text-zinc-950 transition-colors duration-500 ease-out group-hover:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-zinc-600 transition-colors duration-500 ease-out group-hover:text-zinc-300">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-zinc-200/60 bg-[#FAFAFA] py-24 sm:py-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ready in under 2 minutes
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35, ease: EASE }}
            className="mt-5 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl text-balance"
          >
            Create your digital card today.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45, ease: EASE }}
            className="mx-auto mt-3 max-w-md text-sm text-zinc-600 sm:text-base"
          >
            Customize your links, pick a theme, and send an NFC card enquiry
            when you&apos;re ready.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.55, ease: EASE }}
            className="mt-10 flex justify-center"
          >
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-black/5 transition-all duration-200 hover:bg-zinc-800 hover:shadow-lg hover:shadow-black/10 active:scale-[0.97] cursor-pointer"
            >
              Open Profile Builder
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
