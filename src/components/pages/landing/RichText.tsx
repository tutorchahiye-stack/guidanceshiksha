import Link from "next/link";
import type { ReactNode } from "react";

const LINK_SRC = "\\[([^\\]]+)\\]\\(([^)]+)\\)";

/** Plain text of a string that may contain [label](/path) links. */
export const stripLinks = (s: string) => s.replace(new RegExp(LINK_SRC, "g"), "$1");

/** Renders text with inline [label](/path) internal links as <Link>. */
export default function RichText({ text, allow }: { text: string; allow?: (href: string) => boolean }) {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  const re = new RegExp(LINK_SRC, "g");
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const href = m[2];
    if (allow && !allow(href)) {
      out.push(m[1]);
      last = m.index + m[0].length;
      continue;
    }
    out.push(
      href.startsWith("/") ? (
        <Link key={m.index} href={href} className="font-semibold text-[var(--red,#E0243A)] underline underline-offset-2">{m[1]}</Link>
      ) : (
        <a key={m.index} href={href} rel="noopener noreferrer" className="font-semibold text-[var(--red,#E0243A)] underline underline-offset-2">{m[1]}</a>
      ),
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
