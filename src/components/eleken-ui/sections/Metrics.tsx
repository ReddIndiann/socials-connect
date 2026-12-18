import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Reveal, RevealList } from '../animations/Reveal';
import { hoverCard } from '../animations/variants';

type Metric = {
  value: string;
  label: string;
  logo: string;
};

const metrics: Metric[] = [
  { value: '200%', label: 'increased positive feedback', logo: 'NWORX' },
  { value: '2K', label: 'growth in paid users', logo: 'SEOCRAWL' },
  { value: '90%', label: 'drop-off rate addressed', logo: 'MYINTERVIEW' },
  { value: 'x2', label: 'activation rates', logo: 'ZAPLIFY' },
  { value: '30+', label: 'flaws found in one UX audit', logo: 'ADVAN' },
  { value: '$18M', label: 'raised after the redesign', logo: 'AAMPE' },
  { value: '$200M', label: 'Series C raised', logo: 'HUBBLE' },
  { value: 'Full', label: 'platform redesign', logo: 'FRONTEND AI' },
  { value: '1,200', label: 'upvotes & Product of the Day', logo: 'LAMBDA' },
];

export function MetricsStrip() {
  return (
    <section className="border-t border-[#E8ECF1] border-b border-[#E8ECF1] bg-white py-24 md:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="flex items-center justify-between mb-14 md:mb-20">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-[#475467]">
              Real outcomes
            </h2>
            <button
              type="button"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0A0A] hover:text-[#00E58B] transition-colors cursor-pointer"
            >
              See all cases <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 overflow-x-auto pb-6 md:pb-0 no-scrollbar">
            {metrics.map((m) => (
              <motion.div
                key={m.logo}
                whileHover={hoverCard.hover}
                className="flex flex-col gap-2 min-w-[180px]"
              >
                <div className="text-3xl font-bold tracking-tighter text-[#0A0A0A] leading-none">
                  {m.value}
                </div>
                <p className="text-sm text-[#475467] leading-relaxed">{m.label}</p>
                <div className="mt-3 flex h-8 items-center justify-between gap-2">
                  <span className="flex h-6 items-center justify-center rounded border border-[#E8ECF1] bg-[#F8FAFC] px-2 text-[10px] font-bold text-[#475467] uppercase tracking-wider">
                    {m.logo}
                  </span>
                  <ArrowRight className="h-3 w-3 text-[#475467]" />
                </div>
              </motion.div>
            ))}
          </div>
        </RevealList>
      </div>
    </section>
  );
}
