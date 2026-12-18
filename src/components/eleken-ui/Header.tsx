import { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ChevronDown } from 'lucide-react';

const navItems = [
  { label: 'Case studies', href: '#cases' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'About', href: '#about' },
  { label: 'Blog', href: '#blog' },
];

const dropdowns = [
  {
    label: 'Services',
    items: [
      'Product redesign',
      'Design from scratch (MVP)',
      'Team extension',
      'UX audit',
      'Design system',
      'Consulting',
      'Product design engineering',
    ],
  },
  {
    label: 'Industries',
    items: [
      'Sales',
      'Fintech',
      'Healthcare',
      'Marketing',
      'Data',
      'Geoservice',
      'DevTools',
      'AI',
      'Legal tech',
      'Real estate',
    ],
  },
];

type DropdownState = Record<string, boolean>;

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [openDropdowns, setOpenDropdowns] = useState<DropdownState>({});

  const closeMenu = useCallback(() => setIsOpen(false), []);

  const toggleDropdown = (label: string) => {
    setOpenDropdowns((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const closeDropdowns = useCallback(() => setOpenDropdowns({}), []);

  const isDropdownOpen = (label: string) => !!openDropdowns[label];

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[#E8ECF1]/50 bg-[#0A0A0A]/5 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 sm:px-8 lg:px-10">
          {/* Logo */}
          <a
            href="#"
            className="flex items-center gap-2 text-left"
            onClick={closeMenu}
          >
            <span className="text-[1.125rem] font-bold tracking-tight text-[#0A0A0A]">
              Eleken<span className="text-[#00E58B]">UI</span>
            </span>
          </a>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#6B7280]">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="relative px-1 py-1.5 transition-colors cursor-pointer hover:text-[#0A0A0A]"
                onClick={closeMenu}
              >
                <span className="relative">
                  {item.label}
                  <span
                    className="absolute -bottom-1 left-0 w-full h-[1px] bg-[#00E58B] scale-x-0 origin-center transition-transform duration-300 ease-out"
                    aria-hidden="true"
                  />
                </span>
              </a>
            ))}

            {dropdowns.map((dd) => (
              <div
                key={dd.label}
                className="relative group"
                onMouseLeave={closeDropdowns}
              >
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-[#6B7280] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                  onClick={(e) => {
                    e.preventDefault();
                    toggleDropdown(dd.label);
                  }}
                >
                  {dd.label}
                  <ChevronDown
                    className="h-3 w-3 opacity-40 group-hover:opacity-100 transition-opacity"
                  />
                </button>
                {isDropdownOpen(dd.label) && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute z-50 mt-2 left-1/2 -translate-x-1/2 w-60 rounded-xl border border-[#E8ECF1] bg-white p-3 shadow-2xl"
                    onMouseLeave={closeDropdowns}
                  >
                    {dd.items.map((item) => (
                      <a
                        key={item}
                        href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
                        className="block px-3 py-1.5 text-sm text-[#6B7280] rounded-lg hover:bg-[#F8FAFC] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                        onClick={closeMenu}
                      >
                        {item}
                      </a>
                    ))}
                  </motion.div>
                )}
              </div>
            ))}
          </nav>

          {/* Desktop CTAs */}
          <div className="hidden md:flex items-center gap-4">
            <a
              href="#"
              className="text-sm font-medium text-[#6B7280] hover:text-[#0A0A0A] transition-colors cursor-pointer"
              onClick={closeMenu}
            >
              Log in
            </a>
            <a
              href="#"
              className="rounded-xl bg-[#0A0A0A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#161616] cursor-pointer shadow-lg shadow-[#0A0A0A]/10"
              onClick={closeMenu}
            >
              Get started
            </a>
          </div>

          {/* Mobile burger */}
          <button
            type="button"
            className="md:hidden p-2 text-[#0A0A0A] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
          >
            {isOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-b border-[#E8ECF1] bg-white"
          >
            <div className="px-6 py-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold tracking-tight text-[#0A0A0A]">
                    Eleken<span className="text-[#00E58B]">UI</span>
                  </span>
                </div>
                <button
                  type="button"
                  className="text-[#0A0A0A] hover:bg-[#F8FAFC] rounded-lg p-1 transition-colors cursor-pointer"
                  onClick={closeMenu}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-2">
                {navItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    className="block rounded-xl px-4 py-2.5 text-sm font-medium text-[#6B7280] hover:bg-[#F8FAFC] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                    onClick={closeMenu}
                  >
                    {item.label}
                  </a>
                ))}

                {dropdowns.map((dd) => (
                  <div key={dd.label} className="border border-[#E8ECF1] rounded-xl overflow-hidden">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-[#6B7280] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      onClick={() => toggleDropdown(dd.label)}
                    >
                      {dd.label}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isDropdownOpen(dd.label) ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isDropdownOpen(dd.label) && (
                      <div className="bg-[#F8FAFC] divide-y divide-[#E8ECF1]">
                        {dd.items.map((item) => (
                          <a
                            key={item}
                            href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
                            className="block px-4 py-2.5 text-sm text-[#6B7280] hover:bg-white hover:text-[#0A0A0A] transition-colors cursor-pointer"
                            onClick={closeMenu}
                          >
                            {item}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </nav>

              <div className="mt-4 flex flex-col gap-3">
                <a
                  href="#"
                  className="rounded-xl bg-[#0A0A0A] px-4 py-3 text-sm font-medium text-white text-center transition-colors hover:bg-[#161616] cursor-pointer shadow-lg shadow-[#0A0A0A]/10"
                  onClick={closeMenu}
                >
                  Get started
                </a>
                <a
                  href="#"
                  className="text-center text-sm font-medium text-[#6B7280] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                  onClick={closeMenu}
                >
                  Log in
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
