// Client-safe shared tailwind class strings (no server imports).
/** Shared tailwind class strings. */
export const ui = {
  wrap: "mx-auto w-full max-w-6xl px-4 sm:px-6",
  section: "mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14",
  h2: "text-xl font-bold text-[var(--navy,#0B2559)] sm:text-2xl",
  h3: "text-base font-semibold text-[var(--navy,#0B2559)]",
  card: "rounded-xl border border-slate-200 bg-white p-5 shadow-sm",
  muted: "text-sm text-slate-600",
  btn: "inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--accent,#E0243A)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy,#0B2559)]",
  btnAlt: "inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--navy,#0B2559)] px-5 py-2.5 text-sm font-semibold text-[var(--navy,#0B2559)] transition hover:bg-[var(--navy,#0B2559)] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy,#0B2559)]",
  badge: "inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700",
  prose: "space-y-3 text-[15px] leading-7 text-slate-700",
};
export function waLink(num: string, text = "Hello, I would like to know more.") {
  const n = num.replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
export function telLink(p: string) {
  return `tel:${p.replace(/[^\d+]/g, "")}`;
}
export function fmtDate(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}
