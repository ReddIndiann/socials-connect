import { ArrowRight } from 'lucide-react';
import { Reveal, RevealList } from '../animations/Reveal';

interface ProblemsProps {
  onAudit: () => void;
}

export function Problems({ onAudit }: ProblemsProps) {
  const pains = [
    'Trials don&apos;t become customers.',
    'Customers need calls just to get started.',
    'Powerful features sit undiscovered.',
    'Every release adds more support questions and more complexity.',
  ];

  return (
    <section className="border-t border-[#E8ECF1] bg-white py-24 md:py-28">
      <div className="mx-auto max-w-4xl px-6 sm:px-8 lg:px-10">
        <Reveal variant="fadeInUp" delay={0.1}>
          <div className="mb-14 md:mb-20 text-center md:text-left">
            <p className="text-lg text-[#475467] leading-relaxed">
              You&apos;re pouring money into marketing and sales. Shipping what
              customers ask for. Adding the features competitors have, and the ones
              they don&apos;t. But growth still feels harder than it should:
            </p>
          </div>
        </Reveal>

        <RevealList delay={0.2}>
          <div className="space-y-3 md:space-y-4">
            {pains.map((pain, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="shrink-0 text-[#00E58B] font-bold mt-[3px]">
                  ✓
                </span>
                <p className="text-sm text-[#475467] leading-relaxed">{pain}</p>
              </div>
            ))}
          </div>
        </RevealList>

        <Reveal variant="fadeInUp" delay={0.5}>
          <div className="mt-14 md:mt-20">
            <p className="text-sm font-medium text-[#475467] mb-4 md:mb-6">
              Growth problems are usually product problems you haven&apos;t found
              yet.
            </p>
            <p className="text-[#0A0A0A] leading-relaxed">
              A leak can be surprisingly small: one confusing choice, an extra step,
              a feature users don&apos;t know exist. But when hundreds of users hit
              the same problem, a small product decision becomes a big business
              issue.
            </p>
            <div className="mt-10 md:mt-12 flex items-center gap-2">
              <button
                type="button"
                onClick={onAudit}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0A0A] hover:text-[#00E58B] transition-colors cursor-pointer"
              >
                More on UX audit <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
