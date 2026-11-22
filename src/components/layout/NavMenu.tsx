"use client";
import Link from "next/link";
import { useSitePath } from "@/lib/use-site-path";
import { useEffect, useRef, useState } from "react";
import type { NavItem } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";

type Props = { nav: NavItem[]; cta: { label: string; sub?: string; href: string }; phone?: string; whatsapp?: string };

const BP = "(max-width:1200px)";

/** Primary navigation: hover/focus dropdowns + mega columns on desktop, hamburger drawer with accordions on mobile. */
export function NavMenu({ nav, cta, phone, whatsapp }: Props) {
  const path = useSitePath();
  const [on, setOn] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const menu = useRef<HTMLUListElement>(null);

  // close drawer after navigation
  useEffect(() => { setOn(false); setOpenKey(null); }, [path]);

  useEffect(() => {
    document.body.classList.toggle("lock", on);
    const nb = menu.current?.closest(".navbar");
    if (on && menu.current && nb) menu.current.style.top = `${nb.getBoundingClientRect().bottom}px`;
    if (!on) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOn(false);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); document.body.classList.remove("lock"); };
  }, [on]);

  const isMobile = () => typeof window !== "undefined" && window.matchMedia(BP).matches;
  const active = (href: string) => (href === "/" ? path === "/" : !href.includes("#") && !href.includes("?") && (path === href || path.startsWith(href + "/")));

  const sectionActive = (it: NavItem) => active(it.href) || !!it.children?.some((c) => active(c.href));

  const renderMega = (it: NavItem) => {
    const groups: [string, NavItem[]][] = [];
    for (const c of it.children!) {
      const g = c.group ?? "More";
      const found = groups.find((x) => x[0] === g);
      if (found) found[1].push(c); else groups.push([g, [c]]);
    }
    return (
      <ul className="sub mega-box" style={{ gridTemplateColumns: `repeat(${Math.min(groups.length, 3)},minmax(0,1fr))` }}>
        {groups.map(([g, items]) => (
          <li key={g} className="mc">
            <h4>{g}</h4>
            <ul>
              {items.map((c) => (
                <li key={c.href + c.label}>
                  <Link href={c.href}>{c.label}</Link>
                  {c.children && c.children.length > 0 && (
                    <span className="br">{c.children.map((b) => <Link key={b.href} href={b.href}>{b.label}</Link>)}</span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    );
  };

  const renderItem = (it: NavItem, key: string, right: boolean) => {
    const has = !!it.children?.length;
    const mega = has && it.children!.some((c) => c.group);
    const open = openKey === key;
    return (
      <li key={key} className={`${has ? "has" : ""} ${mega ? "mega" : ""} ${open ? "open" : ""} ${right ? "r" : ""} ${sectionActive(it) ? "act" : ""}`.trim()}>
        <Link
          href={it.href}
          aria-current={active(it.href) ? "page" : undefined}
          aria-haspopup={has ? "true" : undefined}
          aria-expanded={has ? open : undefined}
          onClick={(e) => {
            if (has && isMobile()) { e.preventDefault(); setOpenKey(open ? null : key); }
            else if (!has) setOn(false);
          }}
        >
          {it.label}
        </Link>
        {has && (mega ? renderMega(it) : (
          <ul className="sub">
            {it.children!.map((c) => <li key={c.href + c.label}><Link href={c.href}>{c.label}</Link></li>)}
          </ul>
        ))}
      </li>
    );
  };

  return (
    <>
      <Link className="mreg pulse" href={cta.href}>{cta.label}</Link>
      <button type="button" className="burger" aria-label={on ? "Close menu" : "Open menu"} aria-expanded={on} aria-controls="menu" onClick={() => setOn((v) => !v)}>
        <Icon n={on ? "x" : "menu"} />
      </button>
      <ul id="menu" ref={menu} className={on ? "on" : ""} aria-label="Main menu">
        {nav.map((it, i) => renderItem(it, String(i), i >= nav.length - 3))}
        <li className="regli"><Link className="regbtn pulse" href={cta.href}>{cta.label} <Icon n="arrow" /></Link></li>
        {(phone || whatsapp) && (
          <li className="mx">
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}><Icon n="phone" /> Call</a>}
            {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener"><Icon n="chat" /> WhatsApp</a>}
          </li>
        )}
      </ul>
      <Link className="regcta pulse" href={cta.href}>{cta.label}{cta.sub && <small>{cta.sub}</small>}</Link>
    </>
  );
}
