import { Dribbble, Youtube, Facebook, Linkedin, Instagram } from 'lucide-react';

const socials = [
  { name: 'Dribbble', icon: Dribbble, href: 'https://dribbble.com/eleken' },
  { name: 'YouTube', icon: Youtube, href: 'https://www.youtube.com/@eleken.agency/videos' },
  { name: 'Facebook', icon: Facebook, href: 'https://www.facebook.com/eleken.agency/' },
  { name: 'LinkedIn', icon: Linkedin, href: 'https://www.linkedin.com/company/eleken/mycompany/' },
  { name: 'Instagram', icon: Instagram, href: 'https://www.instagram.com/elekenagency/' },
];

const columns = [
  {
    title: 'Services',
    items: [
      'Product redesign',
      'Design from scratch (MVP)',
      'Team extension',
      'UX audit',
      'Design system',
      'Hire UI/UX designer',
      'Design as a service',
      'UX design subscription',
      'Consulting',
      'Product design engineering',
    ],
  },
  {
    title: 'Approach',
    items: ['SaaS design', 'UI/UX design', 'Web design', 'UI/UX audit', 'Mobile design'],
  },
  {
    title: 'Company',
    items: ['Case studies', 'Pricing', 'About', 'Blog', 'Contact us'],
  },
  {
    title: 'Industries',
    items: [
      'Geoservice',
      'Real estate',
      'Healthcare',
      'Legal tech',
      'Marketing',
      'DevTools',
      'Fintech',
      'Sales',
      'Data',
      'AI',
    ],
  },
  {
    title: 'Comparison',
    items: ['Eleken vs Toptal', 'Eleken vs In-house designer', 'Eleken vs Traditional agency'],
  },
  {
    title: 'Stories',
    items: ['How to choose a UI/UX agency'],
  },
  {
    title: 'eBooks',
    items: [
      'A Non-Boring Guide to How UX Research Is Supposed to Work',
      'The UX Design Crash Course for Product Owners',
      'How to Get Along with Designers and Work Well Together',
      'How We Work: Client&apos;s Guide',
      'How Design Impacts Your Growth Metrics',
    ],
  },
  {
    title: 'Policies',
    items: ['Editorial Process', 'Advertising Policy', 'Team of Experts'],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[#E8ECF1] bg-[#F8FAFC] py-20 md:py-24 text-[#0A0A0A]">
      <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-10 mb-16 md:mb-20">
          <div className="flex flex-col gap-4">
            <a href="#" className="flex items-center gap-2">
              <span className="text-[1.125rem] font-bold tracking-tight">
                Eleken<span className="text-[#00E58B]">UI</span>
              </span>
            </a>
            <address className="text-sm text-[#475467] leading-relaxed max-w-xs">
              Kyiv, Ukraine, Dehtiarivska str. 33B<br />
              Eleken US, LLC<br />
              131 Continental Dr, Suite 305<br />
              Newark, DE 19713 US
            </address>
          </div>
          <div className="flex items-center gap-4">
            {socials.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-[#6B7280] hover:text-[#00E58B] transition-colors rounded-lg hover:bg-white"
              >
                <s.icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-6 md:gap-10 mb-16 md:mb-20">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#475467] mb-5 md:mb-6">
                {col.title}
              </h3>
              <ul className="space-y-2">
                {col.items.map((item) => (
                  <li key={item}>
                    <a href="#" className="text-sm text-[#475467] hover:text-[#0A0A0A] transition-colors cursor-pointer">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-[#E8ECF1] pt-10 md:pt-12 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
            2026 Copyright ElekenUI. All rights reserved.
          </p>
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
            <a href="#" className="hover:text-[#0A0A0A] transition-colors cursor-pointer">Privacy</a>
            <span className="mx-1">·</span>
            <a href="#" className="hover:text-[#0A0A0A] transition-colors cursor-pointer">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
