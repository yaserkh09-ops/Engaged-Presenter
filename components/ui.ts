// Shared UI recipes so buttons, inputs, and cards feel identical on every page.
// Floating, borderless aesthetic: separation comes from background tone and
// soft layered drop shadows — never from hairline borders.

export type PresenterMode = "light" | "focus";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/* Primary CTA floats on a soft green-tinted glow. */
export const btnPrimary = `inline-flex items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(28,25,23,0.1),0_8px_20px_-8px_rgba(63,122,82,0.55)] transition-all hover:bg-accent-deep hover:shadow-[0_1px_2px_rgba(28,25,23,0.1),0_10px_24px_-8px_rgba(47,92,64,0.6)] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none ${focusRing}`;

export const btnSecondary = `inline-flex items-center justify-center rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-stone-700 shadow-[0_1px_2px_rgba(28,25,23,0.06),0_6px_16px_-6px_rgba(28,25,23,0.16)] transition-all hover:-translate-y-px hover:shadow-[0_2px_4px_rgba(28,25,23,0.06),0_10px_22px_-6px_rgba(28,25,23,0.2)] disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;

export const btnSecondarySm = `inline-flex items-center justify-center rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-[0_1px_2px_rgba(28,25,23,0.06),0_5px_14px_-6px_rgba(28,25,23,0.16)] transition-all hover:-translate-y-px hover:shadow-[0_2px_4px_rgba(28,25,23,0.07),0_8px_18px_-6px_rgba(28,25,23,0.2)] disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;

/* Floating chip for dark (focus-mode) chrome. */
export const btnDarkSm = `inline-flex items-center justify-center rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-medium text-stone-200 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.7)] transition-all hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;

export const inputBase = `w-full rounded-xl bg-white px-4 py-3 text-base text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.05),0_6px_18px_-8px_rgba(28,25,23,0.14)] transition outline-none placeholder:text-stone-400 focus:shadow-[0_1px_2px_rgba(28,25,23,0.05),0_8px_22px_-8px_rgba(28,25,23,0.16)] focus:ring-2 focus:ring-accent/30`;

export const cardBase =
  "rounded-2xl bg-white shadow-[0_1px_2px_rgba(28,25,23,0.05),0_16px_40px_-16px_rgba(28,25,23,0.22)]";

export const brandEyebrow =
  "text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400";
