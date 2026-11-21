"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

type Props = { label: string; text: string; /** ISO date; omit for a static "dates to be announced" strip */ date?: string; cta: { label: string; href: string } };

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [["Days", Math.floor(s / 86400)], ["Hrs", Math.floor(s / 3600) % 24], ["Min", Math.floor(s / 60) % 60], ["Sec", s % 60]] as const;
}

/** Countdown strip: Days / Hrs / Min / Sec boxes + CTA. Boxes reserve their space before hydration (no layout shift). */
export function CountdownBanner({ label, text, date, cta }: Props) {
  const target = date ? new Date(date).getTime() : NaN;
  const hasDate = !Number.isNaN(target);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!hasDate) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [hasDate]);
  const ended = hasDate && now !== null && target <= now;
  const show = hasDate && !ended;
  const vals = now === null ? null : parts(target - now);

  return (
    <div className="cd" role="region" aria-label={label}>
      <div className="wrap">
        <b>{label}</b>
        {show && (
          <div className="t" role="timer" aria-live="off">
            {(vals ?? [["Days", "--"], ["Hrs", "--"], ["Min", "--"], ["Sec", "--"]] as const).map(([l, v]) => (
              <div key={l}><b>{typeof v === "number" ? String(v).padStart(2, "0") : v}</b><span>{l}</span></div>
            ))}
          </div>
        )}
        <span className="cdtx">{ended ? "Registration deadline has passed. Contact us for the latest status." : text}</span>
        <Link className="btn yel pulse" href={cta.href}>{cta.label} <Icon n="arrow" /></Link>
      </div>
    </div>
  );
}
