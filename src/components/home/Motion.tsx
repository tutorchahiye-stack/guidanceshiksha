"use client";
import { useEffect } from "react";

/**
 * Tiny scroll-reveal + count-up helper for the home page (one IntersectionObserver, no deps).
 * Section blocks fade/slide in once; `[data-count]` numbers count up. Does nothing under prefers-reduced-motion.
 */
export function Motion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("main section > .wrap > *:not(.sec-h)"));
    const below = targets.filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.9);
    below.forEach((el) => el.classList.add("rv"));
    root.classList.add("rvj");
    const count = (el: HTMLElement) => {
      const raw = el.dataset.count ?? "";
      const n = parseInt(raw.replace(/\D/g, ""), 10);
      if (!n) return;
      const plus = raw.endsWith("+");
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1100);
        el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))).toLocaleString("en-IN") + (plus ? "+" : "");
        if (k < 1) requestAnimationFrame(step);
        else el.textContent = raw;
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        el.classList.add("in");
        el.querySelectorAll<HTMLElement>("[data-count]").forEach(count);
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    below.forEach((el) => io.observe(el));
    document.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => { if (!el.closest(".rv")) count(el); });
    return () => io.disconnect();
  }, []);
  return null;
}
