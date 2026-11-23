"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Banner } from "@/sites/types";
import { Icon } from "@/components/ui/Icon";

const TONES: Record<NonNullable<Banner["tone"]>, string> = {
  navy: "linear-gradient(110deg,var(--navy-d),var(--navy) 55%,var(--blue))",
  red: "linear-gradient(110deg,var(--red-d),var(--red) 60%,var(--yel))",
  green: "linear-gradient(110deg,#0b5d3f,#1f8f5f 65%,#37b37e)",
  blue: "linear-gradient(110deg,var(--blue-d),var(--blue) 65%,#5b8cff)",
};
const ext = (h: string) => /^https?:/.test(h);

/** Full-width banner slider (images carry the headline; only a CTA is overlaid): autoplay (paused on hover/focus, off for reduced motion), dots, arrows, swipe, lazy images. */
export function BannerSlider({ banners }: { banners: Banner[] }) {
  const n = banners.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const x0 = useRef<number | null>(null);

  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion:reduce)").matches);
  }, []);
  useEffect(() => {
    if (n < 2 || paused || reduced) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 5500);
    return () => clearInterval(t);
  }, [n, paused, reduced]);

  if (!n) return null;
  return (
    <section
      className="hero bnr"
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        const d = x0.current === null ? 0 : e.changedTouches[0].clientX - x0.current;
        x0.current = null; setPaused(false);
        if (Math.abs(d) > 40) go(i + (d < 0 ? 1 : -1));
      }}
    >
      <div className="slides" style={{ transform: `translateX(-${i * 100}%)`, transition: reduced ? "none" : undefined }}>
        {banners.map((b, k) => {
          const cur = k === i;
          const external = ext(b.href);
          const cls = "btn reg lg";
          const label = <>{b.cta ?? "Know more"} <Icon n="arrow" /></>;
          return (
            <div className="slide" key={k} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} aria-hidden={!cur} style={b.image ? undefined : { background: TONES[b.tone ?? "navy"] }}>
              {b.image ? (
                <picture>
                  {b.mobileImage && <source media="(max-width: 767px)" srcSet={b.mobileImage} width={800} height={1000} />}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.image} alt={b.alt} width={1920} height={600} loading="eager" decoding="async" fetchPriority={k === 0 ? "high" : "low"} />
                </picture>
              ) : (
                <div className="ph">
                  {b.title && <h2>{b.title}</h2>}
                  {b.subtitle && <p>{b.subtitle}</p>}
                </div>
              )}
              {b.image && (external
                ? <a className="bn-hit" href={b.href} target="_blank" rel="noopener noreferrer" tabIndex={cur ? 0 : -1} aria-label={`${b.cta ?? "Know more"}: ${b.alt}`} />
                : <Link className="bn-hit" href={b.href} tabIndex={cur ? 0 : -1} aria-label={`${b.cta ?? "Know more"}: ${b.alt}`} />)}
              <div className={b.image ? "bcta on-img" : "bcta"}>
                {external
                  ? <a className={cls} href={b.href} target="_blank" rel="noopener noreferrer" tabIndex={cur ? 0 : -1}>{label}</a>
                  : <Link className={cls} href={b.href} tabIndex={cur ? 0 : -1}>{label}</Link>}
              </div>
            </div>
          );
        })}
      </div>
      {n > 1 && (
        <>
          <button type="button" className="arr p" aria-label="Previous slide" onClick={() => go(i - 1)}><Icon n="l" /></button>
          <button type="button" className="arr n" aria-label="Next slide" onClick={() => go(i + 1)}><Icon n="r" /></button>
          <div className="dots">
            {banners.map((_, k) => <button key={k} type="button" className={k === i ? "on" : ""} aria-label={`Go to slide ${k + 1}`} aria-current={k === i} onClick={() => go(k)} />)}
          </div>
        </>
      )}
    </section>
  );
}
