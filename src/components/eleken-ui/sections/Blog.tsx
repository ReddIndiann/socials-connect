import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Reveal, RevealList } from '../animations/Reveal';
import { hoverCard } from '../animations/variants';

type Blog = {
  image: string;
  title: string;
  desc: string;
};

const blogs: Blog[] = [
  {
    image: 'https://cdn.prod.website-files.com/5f16d69f1760cdba99c3ce6e/6ab4c89594e02f90a0885153_saas_ux_design_o.webp',
    title: 'UX Design for SaaS: Best Practices for Clearer Product Flows',
    desc: 'Learn how to improve SaaS UX with practical principles for onboarding, dashboards, feature complexity, AI, retention, and continuous optimization.',
  },
  {
    image: 'https://cdn.prod.website-files.com/5f16d69f1760cdba99c3ce6e/6a796700e797d71779be8314_cover.webp',
    title: 'AI Design Workflow That Actually Works in 2026',
    desc: 'Learn the 6-phase AI design workflow we use on every project. We cover how to cut 5–10 days of work down to one hour.',
  },
  {
    image: 'https://cdn.prod.website-files.com/5f16d69f1760cdba99c3ce6e/6a731173ec2c84d1c72959bf_cover.webp',
    title: 'Design System For SaaS: Ready-Made Examples',
    desc: 'Learn how to build a design system for SaaS that scales. Best practices, examples, common mistakes, and a step-by-step framework.',
  },
  {
    image: 'https://cdn.prod.website-files.com/5f16d69f1760cdba99c3ce6e/69839588285fc16e515e80a4_697b712406148079bfae4a5c_product-redesign-examples-airbnb-cover.webp',
    title: 'The Complete Guide to Product Redesign',
    desc: 'Redesign smarter, not riskier. Learn when to redesign, how to do it well, and how to keep users onboard through the transition.',
  },
];

export function Blog() {
  return (
    <section className="border-t border-[#E8ECF1] bg-white py-24 md:py-28" id="blog">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-20 md:mb-24">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              Explore our blog posts
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              Practical guides on SaaS product design, AI workflows, design
              systems, and more.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {blogs.map((b, i) => (
              <motion.div
                key={i}
                whileHover={hoverCard.hover}
                className="rounded-2xl border border-[#E8ECF1] overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#F3F4F6]">
                  <img src={b.image} alt={b.title} className="object-cover w-full h-full" />
                </div>
                <div className="p-8 md:p-10">
                  <h3 className="text-base font-bold text-[#0A0A0A] mb-4 md:mb-5 leading-snug">
                    {b.title}
                  </h3>
                  <p className="text-sm text-[#475467] leading-relaxed">{b.desc}</p>
                </div>
                <div className="px-8 pt-6 pb-8 md:px-10 md:pt-8 md:pb-10 flex items-center gap-2">
                  <button type="button" className="inline-flex items-center gap-2 text-xs font-bold text-[#0A0A0A] hover:text-[#00E58B] transition-colors cursor-pointer uppercase tracking-wider">
                    Read <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </RevealList>
      </div>
    </section>
  );
}

export function SubscriptionCTA({ onBook }: { onBook: () => void }) {
  return (
    <section className="border-t border-[#E8ECF1] bg-[#F8FAFC] py-24 md:py-28">
      <div className="mx-auto max-w-3xl px-6 sm:px-8 lg:px-10 text-center">
        <Reveal variant="fadeInUp" delay={0.1}>
          <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
            Test our SaaS design subscription on your own product
          </h2>
        </Reveal>
        <Reveal variant="fadeInUp" delay={0.2}>
          <p className="text-lg text-[#475467] leading-relaxed mb-12 md:mb-16 mx-auto max-w-xl">
            Give us a part of your product that&apos;s underperforming. We&apos;ll dig
            into the users, evidence, and business goals, identify what we&apos;d change
            and why, and start working on the solution.
          </p>
        </Reveal>
        <Reveal variant="fadeInUp" delay={0.3}>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={onBook}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A0A0A] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#161616] cursor-pointer shadow-lg shadow-[#0A0A0A]/10"
            >
              Book a call <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
