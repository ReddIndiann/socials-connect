import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { Reveal, RevealList } from '../animations/Reveal';

type FAQ = {
  q: string;
  a: string;
};

const faqs: FAQ[] = [
  {
    q: 'What is the minimum contract duration?',
    a: 'The shortest contract we offer is 2 months. However, many of our clients stick around for much longer, sometimes even for years.',
  },
  {
    q: 'Can you do mobile and landing page designs?',
    a: 'Absolutely, our UI/UX design agency handles both web and mobile interfaces. While we don&apos;t take on landing pages as standalone projects, if we&apos;re designing your product, we&apos;ll definitely make those landing pages part of the whole experience.',
  },
  {
    q: 'Will my designer be limited to their timezone?',
    a: 'Most of our designers are in GMT+2, while our clients are mainly in the US. So, here&apos;s how we make it work: if you&apos;re on the US East Coast, for instance, you&apos;re 7 hours behind us. We can catch up and have meetings until your noon.',
  },
  {
    q: 'How long does it take to start?',
    a: 'You can start with a designer pretty much tomorrow. We are a SaaS design company that always has a few designers on the bench, ready to jump in if you need something done urgently.',
  },
  {
    q: 'Do you support part-time subscriptions?',
    a: 'Of course! You can get a full-time or a part-time designer at Eleken. For more details, please check our pricing page.',
  },
  {
    q: 'Can I interview a designer and see their portfolio?',
    a: 'Sure, during the trial intro call, feel free to ask your designer some questions and request to see some of their works. Generally, though, Eleken handles the selection process.',
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="border-t border-[#E8ECF1] bg-white py-24 md:py-28" id="faq">
      <div className="mx-auto max-w-3xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center mb-16 md:mb-20">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              Frequently asked questions
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              Everything you need to know about working with us.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="space-y-2">
            {faqs.map((faq, i) => {
              const isOpen = open === i;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: i * 0.04 }}
                  className="border border-[#E8ECF1] rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-[#0A0A0A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    {faq.q}
                    <ChevronDown
                      className={`h-4 w-4 text-[#6B7280] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="bg-[#F8FAFC] px-6 pb-4 text-sm text-[#475467] leading-relaxed"
                      >
                        {faq.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </RevealList>
      </div>
    </section>
  );
}
