import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Reveal, RevealList } from '../animations/Reveal';
import { hoverCard } from '../animations/variants';

type Case = {
  image: string;
  metric: string;
  metricLabel: string;
  title: string;
  quote?: string;
  alt: string;
};

const cases: Case[] = [
  {
    image: 'https://cdn.prod.website-files.com/5e8b3356a5a8f5321855bbe7/6ab3a4b62adb571cf431b802_case-datawisp%402x.webp',
    metric: '$3.6M',
    metricLabel: 'secured after product redesign',
    title: 'Datawisp — making complex data logic understandable',
    quote: 'Eleken redesigned Datawisp&apos;s core UX to make its complex data logic easier to understand and use.',
    alt: 'Datawisp interface screenshot',
  },
  {
    image: 'https://cdn.prod.website-files.com/5e8b3356a5a8f5321855bbe7/6ab3a4b643f34f202a7357f8_case-seo-alive%402x.webp',
    metric: '0 → 2K',
    metricLabel: 'paid users',
    title: 'SEO Alive — analytics dashboard growth',
    quote: 'Client has seen a huge growth in users (from 0 to 2k) and new paid customers thanks to the new design.',
    alt: 'SEO Alive analytics dashboard',
  },
  {
    image: 'https://cdn.prod.website-files.com/5e8b3356a5a8f5321855bbe7/6ab3a4b699781a0c2dfd2f66_case-nworx%402x.webp',
    metric: '200%',
    metricLabel: 'increase in positive feedback',
    title: 'NWORX — dashboard leaderboard redesign',
    quote: 'There has been a 200% improvement in the positive anecdotes on the App UI.',
    alt: 'NWORX dashboard interface',
  },
  {
    image: 'https://cdn.prod.website-files.com/5e8b3356a5a8f5321855bbe7/6ab3a4b615883a5e4d7a04bf_case-card4-unnamed%402x.webp',
    metric: '2×',
    metricLabel: 'activation rates',
    title: 'Zaplify — contacts management overhaul',
    quote: 'Eleken rebuilt core flows from scratch until the product could onboard users without a single sales call.',
    alt: 'Zaplify contacts management UI',
  },
];

export function CaseStudies() {
  return (
    <section className="border-t border-[#E8ECF1] bg-white py-24 md:py-28" id="cases">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-20 md:mb-24">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              What happens when you fix the right product problem
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              Real products, real results. See how redesigning the right flows
              moved the metrics that matter.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="space-y-24 md:space-y-32">
            {cases.map((c, i) => (
              <motion.div
                key={i}
                whileHover={hoverCard.hover}
                className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-10 items-center"
              >
                <div className="lg:col-span-5 relative">
                  <div className="aspect-video rounded-2xl overflow-hidden border border-[#E8ECF1] bg-[#F3F4F6]">
                    <img src={c.image} alt={c.alt} className="object-cover w-full h-full" />
                  </div>
                </div>
                <div className="lg:col-span-7 flex flex-col justify-center">
                  <div className="flex items-baseline gap-2 mb-4 md:mb-6">
                    <span className="text-3xl font-bold tracking-tighter text-[#0A0A0A] leading-none">
                      {c.metric}
                    </span>
                    <span className="text-sm font-bold text-[#00E58B]">
                      {c.metricLabel}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-[#0A0A0A] mb-4 md:mb-6 leading-snug">
                    {c.title}
                  </h3>
                  <p className="text-sm text-[#475467] leading-relaxed mb-8 md:mb-10">
                    {c.quote}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0A0A] hover:text-[#00E58B] transition-colors cursor-pointer"
                    >
                      Explore <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </RevealList>

        <Reveal variant="fadeInUp" delay={0.6}>
          <div className="mt-24 md:mt-32 flex justify-center">
            <button type="button" className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0A0A] hover:text-[#00E58B] transition-colors cursor-pointer">
              More product design examples <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function YearsSection({ onPortfolio }: { onPortfolio: () => void }) {
  return (
    <section className="border-t border-[#E8ECF1] bg-[#F8FAFC] py-24 md:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-16 md:mb-20">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              11 years and 400+ products means we rarely start from zero
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              We&apos;re a SaaS product design agency that has spent years designing
              complex SaaS products across fintech, healthcare, data-heavy B2B, AI,
              and other industries.
            </p>
          </div>
        </Reveal>

        <Reveal variant="fadeInUp" delay={0.3}>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onPortfolio}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8ECF1] bg-white px-6 py-3 text-sm font-medium text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] cursor-pointer shadow-lg shadow-[#0A0A0A]/5"
            >
              Check portfolio <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
