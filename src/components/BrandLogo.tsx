interface BrandMarkProps {
  variant?: 'black' | 'white';
  className?: string;
}

/**
 * Bespoke monochrome NFC smart-card emblem for eazzzyconnect (Option C):
 * Minimalist horizontal card silhouette with an open corner radiating 2 crisp NFC waves.
 */
export function BrandMark({ variant = 'black', className = 'h-7 w-9' }: BrandMarkProps) {
  const stroke = variant === 'white' ? '#ffffff' : '#09090b';

  return (
    <svg
      viewBox="0 0 40 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Minimalist rounded card silhouette with open top-right corner */}
      <path
        d="M19.2 9H7.3A3.8 3.8 0 0 0 3.5 12.8V23.7A3.8 3.8 0 0 0 7.3 27.5H27.7A3.8 3.8 0 0 0 31.5 23.7V21.5"
        stroke={stroke}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Concentric NFC contactless waves */}
      <path
        d="M24 10.8A6.2 6.2 0 0 1 30.2 17"
        stroke={stroke}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M24 5A12 12 0 0 1 36 17"
        stroke={stroke}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface BrandLogoProps {
  variant?: 'black' | 'white';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: { mark: 'h-3.5 w-[18px]', text: 'text-[11px]', gap: 'gap-1.5' },
  sm: { mark: 'h-5 w-6', text: 'text-[15px]', gap: 'gap-2' },
  md: { mark: 'h-7 w-9', text: 'text-[19px]', gap: 'gap-2.5' },
  lg: { mark: 'h-9 w-11', text: 'text-2xl', gap: 'gap-3' },
};

export function BrandLogo({
  variant = 'black',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const s = SIZE_MAP[size];
  const colorClass = variant === 'white' ? 'text-white' : 'text-[#09090b]';

  return (
    <span className={`inline-flex items-center ${s.gap} ${colorClass} ${className}`}>
      <BrandMark variant={variant} className={s.mark} />
      <span className={`leading-none ${s.text}`}>
        <span className="font-extrabold tracking-[-0.04em]">eazzzy</span>
        <span className="font-normal tracking-[-0.025em]">connect</span>
      </span>
    </span>
  );
}
