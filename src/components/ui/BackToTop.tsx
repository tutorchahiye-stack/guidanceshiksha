"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function BackToTop() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const f = () => setOn(window.scrollY > 600);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <button id="top" type="button" className={on ? "on" : ""} aria-label="Back to top" tabIndex={on ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
      <Icon n="up" />
    </button>
  );
}
