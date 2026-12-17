// Shared Tailwind class strings for KrishiHaat forms.
// Used by the login and register pages so both look identical — extend here
// rather than duplicating class strings in each page.

// Outer card wrapper for a centered auth page.
export const cardClass =
  "w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8";

// Field label (also used for <legend>).
export const labelClass = "block text-sm font-medium text-zinc-700";

// Text input / select base styles. Pair with inputErrorClass when invalid.
// Spacing between label, control, and error comes from the field's
// `space-y-1.5` wrapper — no margins on the control itself.
export const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20";

// Appended to inputClass when the field has a validation error.
export const inputErrorClass =
  "border-red-500 focus:border-red-500 focus:ring-red-500/20";

// <ul> wrapper for inline validation messages below a field.
export const errorListClass =
  "list-inside list-disc space-y-0.5 text-sm text-red-600";

// Primary submit button (includes disabled styles for pending requests).
export const primaryButtonClass =
  "w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

// Secondary (outline) button — e.g. "Continue with Google".
export const secondaryButtonClass =
  "flex w-full items-center justify-center gap-2.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-300";

// Inline link used in form footers ("Already have an account? Log in").
export const secondaryLinkClass =
  "font-medium text-green-700 hover:text-green-800 hover:underline";
