import { useState } from 'react';
import { QrCode, RotateCw, Sparkles, Wifi } from 'lucide-react';
import { CardPrintStyle } from '../types';
import { BrandLogo, BrandMark } from './BrandLogo';

interface NfcCardPreviewProps {
  cardId: string;
  printStyle?: CardPrintStyle;
  printName?: string;
  printTitle?: string;
  handle?: string;
  logoUrl?: string;
  qrDataUrl?: string;
  allowFlip?: boolean;
  defaultSide?: 'front' | 'back';
  compact?: boolean;
}

const CARD_SURFACE: Record<
  string,
  {
    shell: string;
    rim: string;
    text: string;
    muted: string;
    chip: string;
    sheen: string;
    label: string;
  }
> = {
  'plain-white': {
    shell: 'bg-gradient-to-br from-white via-[#f8fafc] to-[#e9eef5]',
    rim: 'ring-1 ring-inset ring-slate-200/90',
    text: 'text-[#0f172a]',
    muted: 'text-slate-500',
    chip: 'border-slate-300/90 bg-slate-100/70',
    sheen: 'from-white/80 via-transparent to-sky-100/35',
    label: 'Matte White PVC',
  },
  'plain-black': {
    shell: 'bg-gradient-to-br from-[#232730] via-[#111318] to-[#07080b]',
    rim: 'ring-1 ring-inset ring-white/15',
    text: 'text-white',
    muted: 'text-zinc-400',
    chip: 'border-white/15 bg-white/5',
    sheen: 'from-white/12 via-transparent to-white/5',
    label: 'Matte Black PVC',
  },
  'custom-logo': {
    shell: 'bg-gradient-to-br from-[#0f172a] via-[#162544] to-[#090e1a]',
    rim: 'ring-1 ring-inset ring-sky-300/20',
    text: 'text-white',
    muted: 'text-sky-200/70',
    chip: 'border-sky-300/25 bg-sky-400/10',
    sheen: 'from-sky-400/20 via-transparent to-indigo-400/15',
    label: 'Custom Brand Print',
  },
};

export function NfcCardPreview({
  cardId,
  printStyle = 'name-and-logo',
  printName,
  printTitle,
  handle,
  logoUrl,
  qrDataUrl,
  allowFlip = true,
  defaultSide = 'front',
  compact = false,
}: NfcCardPreviewProps) {
  const [side, setSide] = useState<'front' | 'back'>(defaultSide);
  const surface = CARD_SURFACE[cardId] || CARD_SURFACE['plain-black'];
  const isCustom = cardId === 'custom-logo';
  const displayName = (printName || '').trim() || 'Your Name';
  const displayTitle = (printTitle || '').trim();
  const displayHandle = (handle || 'yourname').replace(/^@+/, '');

  const showLogo = isCustom && (printStyle === 'logo-only' || printStyle === 'name-and-logo');
  const showName = !isCustom || printStyle === 'name-only' || printStyle === 'name-and-logo';

  return (
    <div className="w-full space-y-2.5">
      <div
        onClick={allowFlip ? () => setSide((s) => (s === 'front' ? 'back' : 'front')) : undefined}
        className={`group relative mx-auto aspect-[1.586/1] w-full max-w-[380px] overflow-hidden rounded-2xl shadow-[0_18px_40px_rgba(15,23,42,0.18)] transition-all duration-300 ${surface.shell} ${surface.rim} ${surface.text} ${
          allowFlip ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_22px_50px_rgba(15,23,42,0.24)]' : ''
        }`}
      >
        {/* Soft specular sheen */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-tr ${surface.sheen}`}
        />

        {side === 'front' ? (
          <div className={`relative z-10 flex h-full flex-col justify-between ${compact ? 'p-4' : 'p-5 sm:p-6'}`}>
            {/* Top Row: Brand mark + NFC symbol */}
            <div className="flex items-start justify-between gap-2">
              <BrandLogo
                variant={cardId === 'plain-white' ? 'black' : 'white'}
                size={compact ? 'xs' : 'sm'}
              />
              <div className="flex items-center gap-1.5">
                <span className={`text-[9px] font-semibold uppercase tracking-[0.16em] ${surface.muted}`}>
                  NFC
                </span>
                <Wifi className={`h-4 w-4 rotate-90 opacity-80`} />
              </div>
            </div>

            {/* Centerpiece: Custom logo or minimal embossed emblem */}
            <div className="my-auto flex flex-col items-center justify-center text-center">
              {showLogo ? (
                logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Card logo preview"
                    className={`${
                      printStyle === 'logo-only'
                        ? compact
                          ? 'max-h-14 max-w-[140px]'
                          : 'max-h-20 max-w-[180px]'
                        : compact
                          ? 'max-h-10 max-w-[110px]'
                          : 'max-h-14 max-w-[150px]'
                    } rounded-lg object-contain drop-shadow-xs`}
                  />
                ) : (
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-xl border border-dashed px-3 py-2 text-[11px] font-medium ${surface.chip} ${surface.muted}`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Your Brand Logo</span>
                  </div>
                )
              ) : (
                !compact && (
                  <div className="opacity-15">
                    <BrandMark
                      variant={cardId === 'plain-white' ? 'black' : 'white'}
                      className="h-9 w-11"
                    />
                  </div>
                )
              )}
            </div>

            {/* Bottom Row: Printed Name / Role or Minimal Handle */}
            <div className="flex items-end justify-between gap-3">
              {showName ? (
                <div className="min-w-0 text-left">
                  <p className={`truncate font-display font-bold tracking-tight ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
                    {displayName}
                  </p>
                  {displayTitle ? (
                    <p className={`truncate text-[10px] sm:text-[11px] ${surface.muted}`}>
                      {displayTitle}
                    </p>
                  ) : (
                    <p className={`truncate font-mono-tech text-[10px] ${surface.muted}`}>
                      @{displayHandle}
                    </p>
                  )}
                </div>
              ) : (
                <p className={`font-mono-tech text-[10px] ${surface.muted}`}>
                  @{displayHandle}
                </p>
              )}

              <span className={`shrink-0 text-[9px] font-medium uppercase tracking-[0.14em] ${surface.muted}`}>
                {surface.label}
              </span>
            </div>
          </div>
        ) : (
          /* Back of Card: QR Backup + Link */
          <div className={`relative z-10 flex h-full flex-col justify-between ${compact ? 'p-4' : 'p-5 sm:p-6'}`}>
            <div className="flex items-center justify-between text-[10px]">
              <span className={`font-semibold uppercase tracking-[0.16em] ${surface.muted}`}>
                Back · QR Backup
              </span>
              <span className={`font-mono-tech ${surface.muted}`}>eazzzyconnect.com</span>
            </div>

            <div className="my-auto flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm sm:h-24 sm:w-24">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for @${displayHandle}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <QrCode className="h-12 w-12 text-[#0f172a]" />
                )}
              </div>
              <div className="min-w-0 text-left space-y-1">
                <p className="text-xs font-bold tracking-tight">Tap or Scan to Connect</p>
                <p className={`text-[11px] leading-snug ${surface.muted}`}>
                  Works on iPhone &amp; Android. No app required for the recipient.
                </p>
                <p className="truncate pt-0.5 font-mono-tech text-[10px] font-semibold opacity-90">
                  eazzzyconnect.com/{displayHandle}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.14em]">
              <span className={surface.muted}>Dynamic Profile · Update Anytime</span>
              <Wifi className="h-3.5 w-3.5 rotate-90 opacity-60" />
            </div>
          </div>
        )}
      </div>

      {allowFlip && (
        <div className="flex items-center justify-center gap-2">
          <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setSide('front')}
              className={`rounded-full px-3 py-1 transition cursor-pointer ${
                side === 'front'
                  ? 'bg-[#0f172a] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#0f172a]'
              }`}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setSide('back')}
              className={`rounded-full px-3 py-1 transition cursor-pointer ${
                side === 'back'
                  ? 'bg-[#0f172a] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#0f172a]'
              }`}
            >
              Back (QR)
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSide((s) => (s === 'front' ? 'back' : 'front'))}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0f172a] cursor-pointer"
          >
            <RotateCw className="h-3 w-3" />
            Flip card
          </button>
        </div>
      )}
    </div>
  );
}
