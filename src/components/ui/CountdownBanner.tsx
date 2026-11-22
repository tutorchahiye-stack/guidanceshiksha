"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Countdown } from "@/sites/types";
import { Icon } from "./Icon";

const UNITS = ["Days", "Hours", "Mins", "Secs"] as const;

function parts(ms: number): number[] {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}
const at = (c: Countdown) => (c.targetAt ? new Date(c.targetAt).getTime() : NaN);

/**
 * Premium deadline strip. Pass one `countdown` or several `countdowns` (e.g. from the DB): the soonest one that has not
 * expired is shown, and the strip disappears once all are over. A countdown without `targetAt` renders as a timer-less announcement.
 * Digit tiles reserve their size before hydration, so there is no layout shift.
 */
export function CountdownStrip({ countdown, countdowns }: { countdown?: Countdown; countdowns?: Countdown[] }) {
  const list = countdowns ?? (countdown ? [countdown] : []);
  const [now, setNow] = useState<number | null>(null);
  const timed = list.some((c) => !Number.isNaN(at(c)));
  useEffect(() => {
    if (!timed) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [timed]);

  const live = list.filter((c) => Number.isNaN(at(c)) || now === null || at(c) > now);
  const sorted = [...live].sort((a, b) => (Number.isNaN(at(a)) ? Infinity : at(a)) - (Number.isNaN(at(b)) ? Infinity : at(b)));
  const c = sorted[0];
  if (!c) return null;
  const target = at(c);
  const hasTimer = !Number.isNaN(target);
  const vals = hasTimer && now !== null ? parts(target - now) : null;

  return (
    <section className="cds" aria-label={c.label}>
      <div className="wrap cds-in">
        <div className="cds-txt">
          <p className="cds-l"><span className="cds-dot" aria-hidden="true" />{c.label}</p>
          {c.subtitle && <p className="cds-s">{c.subtitle}</p>}
        </div>
        {hasTimer && (
          <div className="cds-t" role="timer" aria-label={`Time left: ${vals ? vals.map((v, i) => `${v} ${UNITS[i]}`).join(" ") : "loading"}`}>
            {UNITS.map((u, i) => (
              <div key={u} className={`cds-d${i === 3 ? " sec" : ""}`}>
                <b>{vals ? String(vals[i]).padStart(2, "0") : "--"}</b>
                <span>{u}</span>
              </div>
            ))}
          </div>
        )}
        <Link className="cds-cta" href={c.href} prefetch={c.href.startsWith("/") ? true : undefined}>{c.cta} <Icon n="arrow" /></Link>
      </div>
    </section>
  );
}

/** Adapter for the existing `site.home.countdown` shape ({ label, text, date, cta }). */
export function CountdownBanner({ label, text, date, cta }: { label: string; text: string; date?: string; cta: { label: string; href: string } }) {
  return <CountdownStrip countdown={{ label, subtitle: text, targetAt: date, href: cta.href, cta: cta.label }} />;
}
