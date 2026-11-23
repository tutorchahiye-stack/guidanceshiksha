"use client";
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useSitePath } from "@/lib/use-site-path";
import type { NavItem } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";

type Props = { nav: NavItem[]; cta: { label: string; sub?: string; href: string }; phone?: string; whatsapp?: string };

/** Desktop layout (hover menus) from this width up; below it the header shows the burger + drawer. Keep in sync with chrome CSS. */
const DESKTOP = "(min-width:1180px)";
const OPEN_DELAY = 110;
const CLOSE_DELAY = 240;

const pathOf = (href: string) => href.split(/[?#]/)[0] || "/";

/**
 * Primary navigation. Desktop: hover-intent / click / keyboard driven dropdowns and catalogue mega menus that always stay
 * inside the viewport. Mobile: burger + full-height drawer with accordion sections, scroll lock and a focus trap.
 */
export function NavMenu({ nav, cta, phone, whatsapp }: Props) {
  const path = useSitePath();
  const uid = useId();
  const [drawer, setDrawer] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null); // desktop open panel
  const [acc, setAcc] = useState<string | null>(null); // mobile accordion
  const [tabSel, setTabSel] = useState<Record<string, string>>({}); // active tab of mega menus that have tabs (UG / PG)
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pointer = useRef<string>("mouse");

  const isDesktop = () => typeof window !== "undefined" && window.matchMedia(DESKTOP).matches;
  const closeAll = useCallback(() => { clearTimeout(timer.current); setOpenKey(null); setAcc(null); setDrawer(false); }, []);

  // close everything after navigation
  useEffect(() => { closeAll(); }, [path, closeAll]);

  // header height -> CSS var (drawer offset); desktop overflow guard (progressively tighter spacing instead of wrapping/overlapping)
  useLayoutEffect(() => {
    const hd = navRef.current?.closest<HTMLElement>(".hd");
    const list = listRef.current;
    const holder = navRef.current;
    if (!hd || !list || !holder) return;
    const fit = () => {
      hd.style.setProperty("--hd-h", `${hd.offsetHeight}px`);
      if (!window.matchMedia(DESKTOP).matches) { delete hd.dataset.tight; return; }
      for (const lvl of ["0", "1", "2"]) {
        hd.dataset.tight = lvl;
        if (list.offsetWidth <= holder.clientWidth + 1) break;
      }
      hd.style.setProperty("--hd-h", `${hd.offsetHeight}px`);
    };
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    fit();
    window.addEventListener("resize", schedule);
    document.fonts?.ready.then(schedule).catch(() => {});
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(hd);
    return () => { window.removeEventListener("resize", schedule); ro?.disconnect(); cancelAnimationFrame(raf); };
  }, [nav]);

  // drawer: scroll lock, Escape, focus trap, auto close when the viewport becomes desktop
  useEffect(() => {
    document.body.classList.toggle("lock", drawer);
    if (!drawer) return;
    const nv = navRef.current;
    const first = nv?.querySelector<HTMLElement>("a[href],button");
    first?.focus({ preventScroll: true });
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") { setDrawer(false); burger.current?.focus(); return; }
      if (e.key !== "Tab" || !nv) return;
      const items = [burger.current, ...Array.from(nv.querySelectorAll<HTMLElement>("a[href],button:not([disabled])"))].filter((x): x is HTMLElement => !!x && x.offsetParent !== null);
      if (!items.length) return;
      const a = document.activeElement as HTMLElement | null;
      const i = a ? items.indexOf(a) : -1;
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && (i === items.length - 1 || i === -1)) { e.preventDefault(); items[0].focus(); }
    };
    const mq = window.matchMedia(DESKTOP);
    const onMq = () => mq.matches && setDrawer(false);
    document.addEventListener("keydown", key);
    mq.addEventListener("change", onMq);
    return () => { document.removeEventListener("keydown", key); mq.removeEventListener("change", onMq); document.body.classList.remove("lock"); };
  }, [drawer]);

  // desktop: a plain dropdown must never overflow the right edge of the viewport
  useLayoutEffect(() => {
    if (openKey === null) return;
    const panel = listRef.current?.querySelector<HTMLElement>(`[data-k="${openKey}"] > .hd-panel:not(.hd-mega)`);
    if (!panel) return;
    panel.classList.remove("flip");
    if (panel.getBoundingClientRect().right > window.innerWidth - 8) panel.classList.add("flip");
  }, [openKey]);

  // desktop: click outside closes
  useEffect(() => {
    if (openKey === null) return;
    const down = (e: Event) => { if (!listRef.current?.contains(e.target as Node)) setOpenKey(null); };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [openKey]);

  const schedule = (key: string | null, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpenKey(key), delay);
  };

  const active = (href: string) => { const p = pathOf(href); return p === "/" ? path === "/" : path === p || path.startsWith(p + "/"); };
  const sectionActive = (it: NavItem) =>
    active(it.href) || !!it.children?.some((c) => active(c.href)) || !!it.mega?.columns.some((c) => c.links.some((l) => active(l.href)));

  const onKey = (e: KeyboardEvent<HTMLLIElement>, key: string, has: boolean) => {
    const li = e.currentTarget;
    const t = e.target as HTMLElement;
    pointer.current = "key";
    if (e.key === "Escape" && openKey === key) {
      e.stopPropagation();
      setOpenKey(null);
      li.querySelector<HTMLElement>(".hd-a")?.focus();
      return;
    }
    if (!isDesktop()) return;
    const inPanel = !!t.closest(".hd-panel");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!has) return;
      if (!inPanel) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setOpenKey(key);
          requestAnimationFrame(() => li.querySelector<HTMLElement>(".hd-panel a")?.focus());
        }
        return;
      }
      e.preventDefault();
      const links = Array.from(li.querySelectorAll<HTMLElement>(".hd-panel a"));
      const i = links.indexOf(t);
      const n = e.key === "ArrowDown" ? Math.min(links.length - 1, i + 1) : i - 1;
      if (n < 0) li.querySelector<HTMLElement>(".hd-a")?.focus(); else links[n]?.focus();
    } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !inPanel) {
      const tops = Array.from(listRef.current?.querySelectorAll<HTMLElement>(".hd-a") ?? []).filter((x) => x.offsetParent !== null);
      const i = tops.indexOf(li.querySelector<HTMLElement>(".hd-a")!);
      const n = tops[(i + (e.key === "ArrowRight" ? 1 : -1) + tops.length) % tops.length];
      if (n) { e.preventDefault(); n.focus(); }
    }
  };

  const renderPanel = (it: NavItem, id: string) => {
    if (it.mega) {
      const m = it.mega;
      const curTab = m.tabs ? (tabSel[id] && m.tabs.includes(tabSel[id]) ? tabSel[id] : m.tabs[0]) : null;
      const shownCols = curTab ? m.columns.filter((c) => c.tab === curTab) : m.columns;
      const cols = Math.max(1, Math.min(m.cols ?? shownCols.length, 5));
      return (
        <div id={id} className="hd-panel hd-mega" style={{ ["--mc" as string]: cols }}>
          <p className="hd-all"><Link href={it.href}>All {it.label.toLowerCase()} <Icon n="arrow" /></Link></p>
          {m.tabs && (
            <div className="hd-tabs" role="tablist" aria-label={`${it.label} level`}>
              {m.tabs.map((t) => <button type="button" role="tab" key={t} aria-selected={t === curTab} className={t === curTab ? "on" : ""} onClick={() => setTabSel((p) => ({ ...p, [id]: t }))}>{t}</button>)}
            </div>
          )}
          <div className="hd-cols">
            {shownCols.map((c, ci) => (
              <div className={`hd-col${c.chips ? " pills" : ""}${c.wide ? " wide" : ""}`} key={c.title + ci}>
                {c.title ? <p className="hd-ct">{c.href ? <Link href={c.href}>{c.title}</Link> : c.title}</p> : <p className="hd-ct ghost" aria-hidden="true">&nbsp;</p>}
                {c.hint && <p className="hd-hint">{c.hint}</p>}
                <ul>
                  {c.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href}>{l.label}</Link>
                      {l.sub && l.sub.length > 0 && <span className="hd-sub">{l.sub.map((b) => <Link key={b.href} href={b.href}>{b.label}</Link>)}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {m.foot && m.foot.length > 0 && (
            <div className="hd-foot">{m.foot.map((f, i) => <Link key={f.href + f.label} href={f.href} className={i === 0 ? "pri" : ""}>{f.label} <Icon n="arrow" /></Link>)}</div>
          )}
        </div>
      );
    }
    return (
      <div id={id} className="hd-panel">
        <ul>
          <li className="hd-all"><Link href={it.href}>All {it.label.toLowerCase()} <Icon n="arrow" /></Link></li>
          {it.children!.map((c) => <li key={c.href + c.label}><Link href={c.href} aria-current={active(c.href) && !c.href.includes("?") ? "page" : undefined}>{c.label}</Link></li>)}
        </ul>
      </div>
    );
  };

  const renderItem = (it: NavItem, i: number) => {
    const key = String(i);
    const has = !!(it.mega || it.children?.length);
    const isOpen = openKey === key;
    const accOpen = acc === key;
    const id = `${uid}-p${i}`;
    const cls = ["hd-i", has && "has", it.mega && "mega", isOpen && "open", accOpen && "acc-open", sectionActive(it) && "act", it.href === "/" && "hd-home"].filter(Boolean).join(" ");
    return (
      <li
        key={key}
        data-k={key}
        className={cls}
        onPointerEnter={(e) => { pointer.current = e.pointerType; if (has && e.pointerType === "mouse" && isDesktop()) schedule(key, openKey !== null ? 60 : OPEN_DELAY); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse" && isDesktop() && openKey === key) schedule(null, CLOSE_DELAY); else if (e.pointerType === "mouse" && isDesktop()) clearTimeout(timer.current); }}
        onFocus={() => { if (isDesktop() && !has && openKey !== null) setOpenKey(null); }}
        onBlur={(e) => { if (isDesktop() && openKey === key && !e.currentTarget.contains(e.relatedTarget as Node | null) && pointer.current !== "mouse") setOpenKey(null); }}
        onKeyDown={(e) => onKey(e, key, has)}
      >
        <div className="hd-row">
          <Link
            className="hd-a"
            href={it.href}
            aria-current={active(it.href) && !it.href.includes("?") ? "page" : undefined}
            onClick={(e) => {
              if (!has) return;
              if (!isDesktop()) { e.preventDefault(); setAcc(accOpen ? null : key); }
              else if (pointer.current === "touch" && !isOpen) { e.preventDefault(); setOpenKey(key); }
            }}
          >
            {it.label}
          </Link>
          {has && (
            <button
              type="button"
              className="hd-tg"
              aria-expanded={isDesktop() ? isOpen : accOpen}
              aria-controls={id}
              aria-label={`${it.label} menu`}
              onClick={() => { if (isDesktop()) { clearTimeout(timer.current); setOpenKey(isOpen ? null : key); } else setAcc(accOpen ? null : key); }}
            >
              <Icon n="chev" />
            </button>
          )}
        </div>
        {has && renderPanel(it, id)}
      </li>
    );
  };

  const tel = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "";
  return (
    <>
      <Link className="hd-reg-m" href={cta.href} prefetch>{cta.label}</Link>
      <button
        ref={burger}
        type="button"
        className="hd-burger"
        aria-label={drawer ? "Close menu" : "Open menu"}
        aria-expanded={drawer}
        aria-controls={`${uid}-nav`}
        onClick={() => setDrawer((v) => !v)}
      >
        <Icon n={drawer ? "x" : "menu"} />
      </button>
      <nav id={`${uid}-nav`} ref={navRef} className={`hd-nav${drawer ? " on" : ""}`} aria-label="Main menu">
        <div className="hd-scroll">
          <ul ref={listRef} className="hd-list">{nav.map(renderItem)}</ul>
        </div>
        <div className="hd-dfoot">
          <Link className="hd-dreg" href={cta.href} prefetch>{cta.label} <Icon n="arrow" /></Link>
          {(phone || whatsapp) && (
            <div className="hd-dcall">
              {phone && <a href={tel}><Icon n="phone" /> Call us</a>}
              {whatsapp && <a className="wa" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener"><Icon n="wa-w" /> WhatsApp</a>}
            </div>
          )}
        </div>
      </nav>
      <Link className="hd-cta" href={cta.href} prefetch><span>{cta.label}</span>{cta.sub && <small>{cta.sub}</small>}</Link>
    </>
  );
}
