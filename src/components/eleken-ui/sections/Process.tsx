import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Reveal, RevealList } from '../animations/Reveal';
import { hoverCard } from '../animations/variants';

export function AIProcess() {
  const steps = [
    { num: '01', title: 'Understand your users', body: 'Why they drop out of onboarding, and which feature they never find.' },
    { num: '02', title: 'Know your numbers', body: 'Where activation, conversion, or retention falls, and what that costs you.' },
    { num: '03', title: 'Decide what to fix first', body: 'Which problems are worth solving now, and which can wait.' },
    { num: '04', title: 'Build faster with AI', body: 'Then use AI to ship the right solution, not just more prototypes.' },
  ];

  return (
    <section className="border-t border-[#E8ECF1] bg-white py-24 md:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-20 md:mb-24">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              AI made screens cheap. Product judgment became more valuable
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              Teams come to our SaaS design agency with products built in Lovable,
              Cursor, or Claude Code. The screens usually look fine. That was never
              the hard part.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-20 md:mb-24">
            {steps.map((s) => (
              <motion.div
                key={s.num}
                whileHover={hoverCard.hover}
                className="relative pl-10"
              >
                <div className="absolute left-0 top-0.5 text-[14px] font-bold text-[#00E58B]">
                  {s.num}
                </div>
                <h3 className="text-base font-bold text-[#0A0A0A] mb-3 md:mb-4">{s.title}</h3>
                <p className="text-sm text-[#475467] leading-relaxed">{s.body}</p>
              </motion.div>
            ))}
          </div>
        </RevealList>

        <Reveal variant="fadeInUp" delay={0.6}>
          <div className="relative pl-4 border-l-2 border-[#E8ECF1]">
            <p className="text-[#0A0A0A] leading-relaxed">
              That&apos;s where our designers spend their time now.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function DevHandoff() {
  const steps = [
    {
      title: 'Working Interface',
      body: 'Our designers start with the flows and logic, then use AI to turn them into a working interface fast. Every interaction, state, and visual detail is still shaped by a designer.',
    },
    {
      title: 'Existing Components',
      body: 'AI builds with the components your product already has, like your tables, buttons, forms, and patterns, instead of creating duplicates.',
    },
    {
      title: 'Ready for Integration',
      body: 'Once you approve the design, we open a pull request in your repository. Your developers review the code like any other PR, then integrate it with the real product.',
    },
  ];

  return (
    <section className="border-t border-[#E8ECF1] bg-[#F8FAFC] py-24 md:py-28" id="engineering">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="relative pl-4 border-l-2 border-[#00E58B] mb-20 md:mb-24">
            <p className="text-[#0A0A0A] leading-relaxed">
              Finding the right fix is only half the job. It has to reach production
              intact.
            </p>
          </div>
        </Reveal>

        <Reveal variant="fadeInUp" delay={0.2}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-16 md:mb-20">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              We give your developers working frontend code, not just Figma files
            </h2>
          </div>
        </Reveal>

        <RevealList delay={0.3}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-20 md:mb-24">
            {steps.map((s, i) => (
              <motion.div
                key={s.title}
                whileHover={hoverCard.hover}
                className="relative pl-10"
              >
                <div className="absolute left-0 top-0.5 text-[14px] font-bold text-[#00E58B]">
                  {`0${i + 1}`}
                </div>
                <h3 className="text-base font-bold text-[#0A0A0A] mb-3 md:mb-4">{s.title}</h3>
                <p className="text-sm text-[#475467] leading-relaxed">{s.body}</p>
              </motion.div>
            ))}
          </div>
        </RevealList>

        <Reveal variant="fadeInUp" delay={0.7}>
          <div className="flex justify-center">
            <button
              type="button"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0A0A] hover:text-[#00E58B] transition-colors cursor-pointer"
            >
              More on design engineering <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function WorkWithUs() {
  const items = [
    { title: 'Start when you need us', body: 'We match you with a designer and can get started in days, not months.' },
    { title: 'Work together directly', body: 'Your designer joins your Slack, calls, Figma, GitHub, or whatever your team already uses. No account manager passing messages back and forth.' },
    { title: 'Keep them for as long as there&apos;s work', body: 'Redesign one flow, move to the next, build a design system, help with new features. The same designer keeps the product context.' },
    { title: 'Scale when the workload changes', body: 'Add capacity when the roadmap gets busy. Reduce or pause when development needs time to catch up.' },
  ];

  return (
    <section className="border-t border-[#E8ECF1] bg-white py-24 md:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="text-center md:text-left max-w-2xl mx-auto md:mx-0 mb-20 md:mb-24">
            <h2 className="text-2xl font-bold tracking-tighter text-[#0A0A0A] mb-6 md:mb-8 leading-tightest">
              Work with us like you would with your own designer
            </h2>
            <p className="text-lg text-[#475467] leading-relaxed">
              Most SaaS design agencies hand you an account manager and a project
              scope. We add a dedicated SaaS designer to your team.
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {items.map((item, i) => (
              <motion.div
                key={i}
                whileHover={hoverCard.hover}
                className="relative pl-10"
              >
                <div className="absolute left-0 top-0.5 text-[14px] font-bold text-[#00E58B]">
                  {`0${i + 1}`}
                </div>
                <h3 className="text-base font-bold text-[#0A0A0A] mb-3 md:mb-4">{item.title}</h3>
                <p className="text-sm text-[#475467] leading-relaxed">{item.body}</p>
              </motion.div>
            ))}
          </div>
        </RevealList>
      </div>
    </section>
  );
}
