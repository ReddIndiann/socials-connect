import { motion, type Variants } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Star,
  Wifi,
  Zap,
  Users,
  Smartphone,
  RefreshCw,
  Share2,
  QrCode,
  Clock,
} from 'lucide-react';
import { UserProfile } from '../types';

interface LandingPageProps {
  profile: UserProfile;
  onOpenBuilder: () => void;
  onSimulateTap: () => void;
}

export function LandingPage({
  profile,
  onOpenBuilder,
  onSimulateTap,
}: LandingPageProps) {
  void profile;

  const bentoStats = [
    { stat: '0.3s', desc: 'Tap-to-open speed', tag: 'INSTANT NFC', icon: Zap },
    { stat: '2,500+', desc: 'Active creator profiles', tag: 'EAZZZYCONNECT', icon: Users },
    { stat: '0', desc: 'Apps needed to view', tag: 'IOS + ANDROID', icon: Smartphone, link: true },
    { stat: '100%', desc: 'Live link updates', tag: 'NO REPRINTS', icon: RefreshCw },
    { stat: '15+', desc: 'Social platforms supported', tag: 'ALL LINKS', icon: Share2 },
    { stat: '4.9/5', desc: 'Average user rating', tag: 'VERIFIED', icon: Star },
    { stat: 'QR', desc: 'Backup on every card', tag: 'UNIVERSAL', icon: QrCode },
    { stat: '24/7', desc: 'Profile availability', tag: 'CLOUD SYNC', icon: Clock },
  ];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.05 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 16 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <div className="bg-[#FAFAFA] text-black">
      {/* Centered Hero */}
      <section className="relative flex items-center justify-center overflow-hidden bg-[radial-gradient(#e5e5e5_1px,transparent_1px)] [background-size:24px_24px] py-16 sm:min-h-[calc(100vh-73px)] sm:py-20">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="relative mx-auto max-w-4xl px-5 text-center sm:px-6"
        >
          <motion.h1
            variants={itemVariants}
            className="font-display text-3xl font-bold tracking-[-0.03em] text-black sm:text-6xl lg:text-[4.75rem] leading-[1.08] sm:leading-[1.03]"
          >
            One-tap NFC profiles
            <br />
            for modern creators
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="mx-auto mt-4 max-w-2xl text-base text-neutral-600 sm:mt-6 sm:text-xl leading-relaxed"
          >
            For founders, creators, and teams who are done spelling out social
            handles. Pair your custom eazzzyconnect page with an NFC card and
            share everything in a single tap.
          </motion.p>

          <motion.div
            variants={itemVariants}
            className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:mt-10 sm:flex-row sm:items-center sm:gap-4"
          >
            <button
              type="button"
              onClick={onOpenBuilder}
              className="w-full sm:w-auto rounded-md bg-[#00E58B] px-7 py-3.5 text-sm sm:text-base font-semibold text-black transition hover:bg-[#00C978] cursor-pointer"
            >
              Build your profile
            </button>

            <button
              type="button"
              onClick={onSimulateTap}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-7 py-3.5 text-sm sm:text-base font-medium text-black transition hover:border-black cursor-pointer"
            >
              Preview NFC tap
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        </motion.div>
      </section>

      {/* 4x2 Bento Metric Cards Grid */}
      <section className="pb-16 md:pb-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {bentoStats.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.stat + item.tag}
                  onClick={item.link ? onSimulateTap : undefined}
                  className={`group flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:border-neutral-300 ${
                    item.link ? 'cursor-pointer hover:border-black' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-black transition-colors group-hover:bg-[#00E58B] group-hover:border-[#00E58B]">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    {item.link && (
                      <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5 text-neutral-400" />
                    )}
                  </div>

                  <div className="mt-4 sm:mt-6">
                    <p className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-black">
                      {item.stat}
                    </p>
                    <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <p className="mt-4 sm:mt-6 border-t border-neutral-100 pt-3 sm:pt-4 font-mono-tech text-[10px] sm:text-[11px] font-semibold tracking-wider text-neutral-400">
                    {item.tag}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Two-Column Feature Section + Isometric Wireframe */}
      <section className="overflow-hidden border-t border-neutral-200 bg-white py-14 sm:py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy + Outcomes / What you get */}
            <motion.div
              variants={{
                hidden: { opacity: 0 },
                show: {
                  opacity: 1,
                  transition: { staggerChildren: 0.12 },
                },
              }}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-6"
            >
              <motion.h2
                variants={itemVariants}
                className="font-display text-3xl font-bold tracking-tight text-black sm:text-4xl"
              >
                Instant tap-to-connect
              </motion.h2>

              <div className="mt-5 space-y-4 text-base text-neutral-600 leading-relaxed">
                <motion.p variants={itemVariants}>
                  For creators and teams who want to share their entire digital
                  presence without paper cards or awkward handle spelling.
                </motion.p>
                <motion.p variants={itemVariants}>
                  We turn your links, bio, and contact card into a fast,
                  mobile-first page that opens the moment your NFC card touches
                  any phone.
                </motion.p>
              </div>

              <motion.button
                variants={itemVariants}
                type="button"
                onClick={onOpenBuilder}
                className="mt-7 inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-[#00E58B] px-6 py-3 text-sm font-semibold text-black transition hover:bg-[#00C978] cursor-pointer"
              >
                Open profile builder
                <ArrowRight className="h-4 w-4" />
              </motion.button>

              <div className="mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 border-t border-neutral-200 pt-8">
                <motion.div variants={itemVariants}>
                  <h3 className="font-display text-sm font-bold text-black">
                    Outcomes
                  </h3>
                  <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                    Faster networking, higher profile visits, zero app friction,
                    and instant contact saves.
                  </p>
                </motion.div>
                <motion.div variants={itemVariants}>
                  <h3 className="font-display text-sm font-bold text-black">
                    What you get
                  </h3>
                  <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                    Custom eazzzyconnect URL, live theme editor, NTAG215 card
                    pairing, and QR code backup.
                  </p>
                </motion.div>
              </div>
            </motion.div>

            {/* Right: eazzzyconnect NFC Card + Phone Tap Visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 24 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center lg:col-span-6"
            >
              <div className="relative flex h-80 w-full max-w-sm items-center justify-center">
                {/* Minimalist Phone Frame */}
                <div className="h-72 w-44 rounded-[2rem] border-2 border-neutral-200 bg-neutral-50 p-3 shadow-md flex flex-col justify-between">
                  <div className="mx-auto h-1.5 w-10 rounded-full bg-neutral-300" />
                  <div className="space-y-2 px-1 text-center">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-black text-xs font-bold text-[#00E58B]">
                      AR
                    </div>
                    <div>
                      <p className="font-display text-xs font-bold text-black">Kwame Mensah</p>
                      <p className="text-[10px] text-neutral-500">eazzzyconnect.io/alex</p>
                    </div>
                    <div className="rounded-md bg-white border border-neutral-200 py-1.5 text-[10px] font-medium text-black">
                      Instagram
                    </div>
                    <div className="rounded-md bg-white border border-neutral-200 py-1.5 text-[10px] font-medium text-black">
                      LinkedIn
                    </div>
                    <div className="rounded-md bg-[#00E58B] py-1.5 text-[10px] font-semibold text-black">
                      Save Contact
                    </div>
                  </div>
                  <div className="mx-auto h-1 w-12 rounded-full bg-neutral-300" />
                </div>

                {/* Floating eazzzyconnect NFC Card */}
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute right-2 sm:-right-2 top-8 w-44 sm:w-52 rounded-xl bg-black p-4 text-white shadow-xl border border-neutral-800"
                >
                  <div className="flex items-center justify-between">
                    <img
                      src="/logo-icon.jpg"
                      alt="eazzzyconnect"
                      className="h-8 w-8 rounded-lg object-cover"
                    />
                    <Wifi className="h-5 w-5 rotate-90 text-[#00E58B]" />
                  </div>
                  <p className="mt-5 font-display text-sm font-bold">eazzzyconnect</p>
                  <p className="font-mono-tech text-[11px] text-[#00E58B]">
                    keep it eazzzy.
                  </p>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
