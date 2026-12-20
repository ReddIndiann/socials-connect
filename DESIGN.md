# eazzzyconnect — Design Corrections

Captured via the `learn-taste` principle: every design correction made, with its reason, so the next agent/session doesn't repeat the same mistakes.

## Public Profile View (NFC tap page) — `src/components/PublicProfileView.tsx`

| Correction | Reason |
|---|---|
| `min-h-screen` → `min-h-[100dvh]` | Mobile address bars shrink the viewport. `100svh`/`100dvh` prevents the page from looking short or getting clipped by the browser chrome right after an NFC tap. |
| Added `pt-[max(40px,env(safe-area-inset-top))]` and `pb-[max(40px,env(safe-area-inset-bottom))]` | Notch / dynamic island and home indicator safe areas. Content must not sit behind the notch or be unreachable behind the home bar. |
| `overflow-hidden overscroll-behavior-contain` | Stops the page from rubber-banding / scrolling past the edge on iOS, which makes a web page feel like a website instead of a native card. |
| `[touch-action:manipulation]` on root + buttons | Disables double-tap-to-zoom delay on buttons so taps feel instant and native. |
| `* { -webkit-tap-highlight-color: transparent }` | Removes the default blue/grey flash on tap so custom button states (emerald → emerald-dark) feel intentional. |
| `@media (hover: none) and (pointer: coarse)` hover reset | After a tap on mobile, `:hover` states "stick" and leave a highlighted card until the user taps elsewhere. Hover-only visual changes are now gated to fine-pointer devices; touch gets `:active` only. |
| `h1` + bio: `[overflow-wrap:anywhere]` / `line-clamp-3` | Break-ui: very long names or bios would overflow or break the layout. Names wrap anywhere; bios clamp to 3 lines so the page never collapses under worst-case text. |
| Primary CTA hover: `bg-[#00E58B]` → `hover:bg-[#00C978]` | Removed an incorrect `hover:bg-[#E04400]` (red) on the emerald save button — a red hover on a green action is confusing and lowers trust. |

## Landing Page — `src/components/LandingPage.tsx`

| Correction | Reason |
|---|---|
| Background: added soft gradient mesh blobs (`bg-emerald-50/40`, `bg-zinc-100/60`, `blur-[120px]`) | Flat `#FAFAFA` feels cheap. A subtle off-white mesh adds depth and premium feel without competing with content (apple-design: "subtle depth, not decoration"). |
| Hero section: `min-h-[100dvh] flex flex-col justify-center` + reduced padding | Hero now fits within one viewport height — copy + phone preview fully visible on load, vertically centered, no scroll needed. |
| Hero `h1`: `text-4xl` → `text-5xl`/`text-6xl`/`text-7xl`, `tracking-tight` → `tracking-tighter`, `leading-none`, `text-balance` | Larger, tighter display typography reads as a headline, not body copy. `text-balance` prevents awkward wrapping on wide screens. |
| Subhead: added "no app required" | The NFC value proposition needs to be explicit in the hero, not buried in the features grid. |
| Buttons: `shadow-sm` → `shadow-lg shadow-black/5`, `py-3` → `py-3.5`, `px-5` → `px-6`, larger hover shadows | Primary/secondary CTAs needed more visual weight and a clearer lift on hover to feel tappable. |
| Choreographed animation: hero copy first, then phone preview (`delay: 0.12s`), then "no install needed" caption (`delay: 0.36s`) | Previously copy and phone animated simultaneously. Staggered reveals give the eye a single focal point at a time and feel more intentional (choreograph principle). |
| Feature cards: staggered entrance (`delay: index * 0.12s`), `p-6` (was `p-5`), `hover:bg-white` | Staggered entry keeps attention moving left→right. Slightly more padding and a white hover state make cards feel like physical objects you can touch. |
| Bottom CTA: staggered lines (badge → headline → body → button), `text-3xl`/`text-4xl` headline | Each line fades up in sequence instead of all at once; the CTA now reads as a moment, not a block. |
| `text-emerald-500` accent used consistently for highlight span | The emerald accent is now the single brand accent color across hero, stats, and feature icons. |

## Global — `src/index.css`

| Correction | Reason |
|---|---|
| Added mobile-native hover-reset media query + tap-highlight removal + `touch-action: manipulation` | Makes the whole site feel native on phones, which is the core use case (NFC tap → phone screen). |

## Still to consider (not yet applied)

- **Builder page**: apply same break-ui stress tests (20+ links, 60-char handle, missing avatar, empty bio).
- **Public profile links**: add `:active` scale feedback (`active:scale-[0.98]`) like `PhonePreview` already has — parity between standalone and embedded preview.
- **Avatar upload**: validate file size/type before reading to avoid OOM on huge uploads.
