"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

function useOverlay(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.querySelector<HTMLElement>("input,select,textarea,button:not([data-close])")?.focus({ preventScroll: true });
    if (!el?.contains(document.activeElement)) el?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "Tab" && el) {
        const f = Array.from(el.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex='-1'])"));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", key);
    const ov = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = ov; prev?.focus?.(); };
  }, [open, onClose]);
  return ref;
}

type Props = { open: boolean; onClose: () => void; title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode };

function Panel({ cls, open, onClose, title, subtitle, children, footer }: Props & { cls: string }) {
  const ref = useOverlay(open, onClose);
  if (!open) return null;
  return (
    <>
      <div className="a-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={cls}>
        <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: "var(--a-border)" }}>
          <div className="min-w-0 flex-1">
            <h2 className="a-h2 truncate">{title}</h2>
            {subtitle && <div className="a-muted mt-0.5 text-[12.5px]">{subtitle}</div>}
          </div>
          <button data-close type="button" className="a-btn a-btn-ghost a-btn-icon" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t px-4 py-3" style={{ borderColor: "var(--a-border)" }}>{footer}</div>}
      </div>
    </>
  );
}

export const Drawer = (p: Props) => <Panel cls="a-drawer" {...p} />;
export const Modal = (p: Props) => <Panel cls="a-modal" {...p} />;
