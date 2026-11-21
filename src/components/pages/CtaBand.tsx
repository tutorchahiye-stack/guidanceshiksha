import Link from "next/link";
import { ui } from "./meta";

/** Strong call to action: Register Now + Enquire. */
export default function CtaBand({ title = "Ready to take the next step?", text = "Register on the portal or talk to a counsellor. We will guide you through every stage.", registerLabel = "Register Now", registerHref = "/registration", enquireHref = "/contact" }: { title?: string; text?: string; registerLabel?: string; registerHref?: string; enquireHref?: string }) {
  return (
    <div className="mt-10 flex flex-col gap-4 rounded-2xl bg-[var(--navy,#0B2559)] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="min-w-0">
        <h2 className="!text-xl !text-white sm:!text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-slate-200">{text}</p>
      </div>
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
        <Link href={registerHref} className={ui.btn}>{registerLabel}</Link>
        <Link href={enquireHref} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white hover:text-[var(--navy,#0B2559)]">Enquire Now</Link>
      </div>
    </div>
  );
}
