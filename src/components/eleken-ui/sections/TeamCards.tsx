import { motion } from 'framer-motion';
import { Reveal, RevealList } from '../animations/Reveal';
import { hoverCard } from '../animations/variants';

type Card = {
  title: string;
  body: string;
};

const cards: Card[] = [
  {
    title: 'The product is powerful. Users just don&apos;t see it.',
    body: 'You&apos;ve added features without rethinking how they fit. Users get overwhelmed, features go unnoticed, and customers need too much help.',
  },
  {
    title: 'We launch in two months, and the product isn&apos;t ready.',
    body: 'The product works. The launch date is set. But after months of building with developers, AI, or both, the experience still feels like a prototype.',
  },
  {
    title: 'People sign up, then they vanish.',
    body: 'Marketing does its job, but few sign-ups activate or pay. New users don&apos;t see the value fast, so they leave before the product can prove itself.',
  },
  {
    title: 'We need to get rid of the Figma → developer handoff.',
    body: 'Your team finishes in Figma, then development rebuilds the interface. It slows releases and creates another place for the experience to change.',
  },
  {
    title: 'Design moves too slow for our roadmap.',
    body: 'Developers move quickly with AI. Design still runs manually, so features wait for mockups or get freestyled in code, and the product pays for it later.',
  },
  {
    title: 'The sprint is on fire — and our designer just left.',
    body: 'They quit. Went on maternity leave. Their contract ended. Or your one designer simply can&apos;t keep up with what development needs this time.',
  },
];

export function TeamCards() {
  return (
    <section className="border-t border-[#E8ECF1] bg-[#F8FAFC] py-24 md:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-20 md:mb-24">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              What brings SaaS teams to us
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              For SaaS teams with a product that works but doesn&apos;t convert,
              retain, or feel as good as it should.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {cards.map((card, i) => (
              <motion.div
                key={i}
                whileHover={hoverCard.hover}
                className="rounded-xl border border-[#E8ECF1] bg-white p-8"
              >
                <h3 className="text-base font-bold text-[#0A0A0A] mb-4 md:mb-6 leading-snug">
                  {card.title}
                </h3>
                <p className="text-sm text-[#475467] leading-relaxed">{card.body}</p>
              </motion.div>
            ))}
          </div>
        </RevealList>
      </div>
    </section>
  );
}

export function ServiceCards() {
  const services = [
    {
      title: 'Product redesign',
      body: 'For SaaS teams with a product that works but doesn&apos;t convert, retain, or feel as good as it should.',
      outcome: 'Higher conversion, better adoption, less support, stronger retention',
    },
    {
      title: 'Design from scratch (MVP)',
      body: 'For founders who&apos;ve built the product with developers, AI, or both but aren&apos;t ready to put it in front of customers yet.',
      outcome: 'Launch-ready product, faster time to market, better first impression',
    },
    {
      title: 'Team extension',
      body: 'For product teams whose roadmap is moving faster than their design capacity.',
      outcome: 'No design bottleneck, faster shipping, flexible capacity, no long-term hire',
    },
    {
      title: 'UX audit',
      body: 'For teams that know something isn&apos;t working but aren&apos;t sure what&apos;s causing it or what to fix first.',
      outcome: 'Clear priorities, less guesswork, better usability, a roadmap for what to fix first',
    },
    {
      title: 'Design system',
      body: 'For teams shipping fast and watching every new feature make the product a little less consistent.',
      outcome: 'Faster development, consistent UX, less rework, AI-ready product foundation',
    },
    {
      title: 'Product design engineering',
      body: 'Working frontend code, not just Figma files — shipped through GitHub.',
      outcome: 'Design-to-production in one workflow, no double build',
    },
  ];

  return (
    <section className="border-t border-[#E8ECF1] bg-white py-24 md:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-20 md:mb-24">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              Our SaaS product design services
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              We find where users struggle, drop off, or miss the value you&apos;ve
              built — then redesign those flows around the business outcome you
              need.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {services.map((s, i) => (
              <motion.div
                key={i}
                whileHover={hoverCard.hover}
                className="rounded-xl border border-[#E8ECF1] bg-white p-8"
              >
                <h3 className="text-base font-bold text-[#0A0A0A] mb-4 md:mb-5 leading-snug">
                  {s.title}
                </h3>
                <p className="text-sm text-[#475467] leading-relaxed mb-5 md:mb-6">
                  {s.body}
                </p>
                <p className="text-xs font-bold text-[#00E58B] leading-tight uppercase tracking-wider">
                  {s.outcome}
                </p>
              </motion.div>
            ))}
          </div>
        </RevealList>
      </div>
    </section>
  );
}
