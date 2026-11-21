"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

type Item = { icon: string; value: string; label: string };
const RE = /^(\D*)(\d[\d,]*)(\D*)$/;

function Counter({ value }: { value: string }) {
  const m = RE.exec(value);
  const end = m ? parseInt(m[2].replace(/,/g, ""), 10) : NaN;
  const [shown, setShown] = useState<number | null>(null); // null = show final value (SSR / no-JS / reduced motion)
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!m || Number.isNaN(end) || m[3].includes(":") || window.matchMedia("(prefers-reduced-motion:reduce)").matches || !("IntersectionObserver" in window)) return;
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    setShown(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 1200);
        setShown(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step); else setShown(null);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const text = shown === null || !m ? value : `${m[1]}${m[2].includes(",") ? shown.toLocaleString("en-IN") : shown}${m[3]}`;
  return <b ref={ref}>{text}</b>;
}

/** Animated stats band (counts up when scrolled into view). Non-numeric values are shown as is. */
export function StatsCounters({ items }: { items: Item[] }) {
  return (
    <div className="cnt" role="list">
      {items.map((s) => (
        <div key={s.label} role="listitem">
          <Icon n={s.icon} />
          <Counter value={s.value} />
          <span>{s.label}</span>
        </div>
      ))}
    </div>
  );
}
