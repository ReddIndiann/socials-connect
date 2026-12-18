import { motion } from 'framer-motion';
import { Quote } from 'lucide-react';
import { Reveal, RevealList } from '../animations/Reveal';
import { hoverCard } from '../animations/variants';

type Testimonial = {
  logo: string;
  name: string;
  role: string;
  quote: string;
  avatar: string;
};

const testimonials: Testimonial[] = [
  {
    logo: 'LEXO',
    name: 'Mathew Beechener',
    role: 'Product Manager',
    quote: 'The designs helped us to generate significant customer excitement and help investors align with our product&apos;s vision and potential.',
    avatar: 'https://cdn.prod.website-files.com/697b712306148079bfae08e3/697b712306148079bfae2abc_img-avatar-08.webp',
  },
  {
    logo: 'SMARTPIN',
    name: 'Jeff Houlé',
    role: 'Co-Founder',
    quote: 'When priorities shifted—as they often do in a fast-moving startup—they adapted immediately, re-scoping tasks and providing quick, thoughtful solutions without missing a beat.',
    avatar: 'https://cdn.prod.website-files.com/697b712306148079bfae08e3/697b712406148079bfae2d75_logo-avatar-50.webp',
  },
  {
    logo: 'WEBCRUMPS',
    name: 'Christopher Byrd',
    role: 'Integrator & EVP',
    quote: 'Items were delivered on time and we found that our designer was almost always ahead of my internal team.',
    avatar: 'https://cdn.prod.website-files.com/5e8b3356a5a8f5321855bbe7/68d1a89b2d431100c4249d12_img-avatar-29.png',
  },
  {
    logo: 'FLORET',
    name: 'Tanay Kothari',
    role: 'CEO',
    quote: 'The team are true professionals and I felt as though we were immediately getting value from our collaboration.',
    avatar: 'https://cdn.prod.website-files.com/697b712306148079bfae08e3/697b712406148079bfae2ac3_img-avatar-10.webp',
  },
];

export function Testimonials() {
  return (
    <section className="border-t border-[#E8ECF1] bg-[#F8FAFC] py-24 md:py-28" id="testimonials">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center mb-16 md:mb-20">
            <div className="flex items-center justify-center gap-2 mb-6 md:mb-8">
              <span className="text-[12px] font-bold text-[#475467] uppercase tracking-wider">4.9</span>
              <span className="text-[12px] font-medium text-[#475467]">is our Clutch average</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              Here&apos;s what SaaS founders and product teams shared
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed max-w-xl mx-auto">
              Real feedback from teams we&apos;ve worked with.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {testimonials.map((t, i) => (
              <motion.div
                key={i}
                whileHover={hoverCard.hover}
                className="bg-white p-8 rounded-xl border border-[#E8ECF1] relative"
              >
                <div className="absolute top-6 left-6 text-[#00E58B] opacity-30">
                  <Quote className="h-5 w-5" />
                </div>
                <p className="text-sm text-[#475467] leading-relaxed mb-8 md:mb-10 pr-6">
                  {t.quote}
                </p>
                <div className="flex items-center gap-3">
                  <img src={t.avatar} alt={t.name} className="h-10 w-10 rounded-full object-cover border border-[#E8ECF1]" />
                  <div>
                    <p className="text-xs font-bold text-[#0A0A0A] leading-none">{t.name}</p>
                    <p className="text-[10px] text-[#6B7280] leading-none uppercase tracking-wider">
                      {t.role}
                    </p>
                  </div>
                </div>
                <div className="absolute bottom-6 left-6 flex items-end gap-1">
                  <span className="text-[10px] text-[#6B7280] opacity-60">by</span>
                  <span className="text-[10px] font-bold text-[#475467] uppercase tracking-wider">
                    {t.logo}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </RevealList>
      </div>
    </section>
  );
}
