import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '../animations/Reveal';
import { hoverButton } from '../animations/variants';

interface HeroProps {
  onBookCall: () => void;
  onPortfolio: () => void;
}

export function Hero({ onBookCall, onPortfolio }: HeroProps) {
  return (
    <section className="relative pt-20 pb-32 md:pt-32 md:pb-40 overflow-hidden">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.05}>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E8ECF1] bg-[#F8FAFC] px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#475467] mb-10 md:mb-14">
            Product design agency for B2B SaaS
          </div>
        </Reveal>

        <Reveal variant="fadeInUp" delay={0.15}>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-4xl font-bold tracking-tighter text-[#0A0A0A] leading-tightest md:text-5xl lg:text-[4rem] mb-8 md:mb-12 text-balance"
          >
            UI/UX design that{' '}
            <span className="text-[#00E58B]">actually converts</span>
          </motion.h1>
        </Reveal>

        <Reveal variant="fadeInUp" delay={0.25}>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mx-auto max-w-2xl text-lg text-[#475467] leading-relaxed mb-12 md:mb-16 lg:mb-20"
          >
            For SaaS teams whose product has outgrown its developer-built
            interface, whose launch is close, or who need more design hands. You
            get a dedicated expert in SaaS product design who starts within a
            week and stays as long as you need.
          </motion.p>
        </Reveal>

        <Reveal variant="fadeInUp" delay={0.35}>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <motion.button
              whileHover={hoverButton.hover}
              whileTap={hoverButton.tap}
              onClick={onBookCall}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A0A0A] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#161616] cursor-pointer shadow-lg shadow-[#0A0A0A]/10"
            >
              Book a call <ArrowRight className="h-4 w-4" />
            </motion.button>
            <motion.button
              whileHover={hoverButton.hover}
              whileTap={hoverButton.tap}
              onClick={onPortfolio}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8ECF1] bg-white px-6 py-3 text-sm font-medium text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] cursor-pointer"
            >
              Check portfolio <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        </Reveal>

        <Reveal variant="fadeInUp" delay={0.45}>
          <div className="mt-20 md:mt-24 flex items-center gap-2">
            <ArrowRight className="h-4 w-4 text-[#0A0A0A]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#475467]">Explore work</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function TrustBar() {
  return (
    <section className="border-t border-[#E8ECF1] bg-[#F8FAFC] py-10 md:py-14">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="h-3 w-3 fill-[#00E58B] text-[#00E58B]">★</span>
            ))}
            <span className="text-sm font-semibold text-[#0A0A0A]">100+ reviews on Clutch.co</span>
          </div>
          <div className="hidden md:block text-[10px] font-bold uppercase tracking-widest text-[#6B7280]">
            Trusted by SaaS teams worldwide
          </div>
        </div>
      </div>
    </section>
  );
}
