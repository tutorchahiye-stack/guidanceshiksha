"use client";

import { type RefObject, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PROGRAMMES, type PortalProgrammeConfig } from "@/data/programmes";
import { Icon } from "./Icon";
import { usePortalStore, type PortalStore } from "./storage";
import type { PortalSite } from "./types";

type Ctx = {
  site: PortalSite;
  config: PortalProgrammeConfig;
  store: PortalStore;
  /** Files chosen in this browser session (kept in memory only, like the original). */
  files: RefObject<Record<string, File>>;
  toast: (text: string) => void;
  openModal: (node: ReactNode) => void;
  closeModal: () => void;
  /** Open the browser print dialog for a printable document. */
  print: (node: ReactNode) => void;
};

const PortalCtx = createContext<Ctx | null>(null);
export const usePortal = (): Ctx => {
  const c = useContext(PortalCtx);
  if (!c) throw new Error("usePortal must be used inside <PortalProvider>");
  return c;
};

export function PortalProvider({ site, children }: { site: PortalSite; children: ReactNode }) {
  const store = usePortalStore(site.key);
  const files = useRef<Record<string, File>>({});
  const [toastText, setToastText] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [modal, setModal] = useState<ReactNode>(null);
  const [printNode, setPrintNode] = useState<ReactNode>(null);
  const [layer, setLayer] = useState<HTMLElement | null>(null);

  useEffect(() => { setLayer(document.body); }, []);

  const toast = useCallback((text: string) => {
    setToastText(text); setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 3200);
  }, []);
  const openModal = useCallback((node: ReactNode) => setModal(node), []);
  const closeModal = useCallback(() => setModal(null), []);
  const print = useCallback((node: ReactNode) => setPrintNode(node), []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setModal(null); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [modal]);

  // Print once the printable node has been rendered into the #prt layer.
  useEffect(() => {
    if (!printNode) return;
    document.body.classList.add("portal-printing");
    const t = setTimeout(() => {
      window.print();
      document.body.classList.remove("portal-printing");
      setPrintNode(null);
    }, 50);
    return () => { clearTimeout(t); document.body.classList.remove("portal-printing"); };
  }, [printNode]);

  const value = useMemo<Ctx>(
    () => ({ site, config: PROGRAMMES[site.key], store, files, toast, openModal, closeModal, print }),
    [site, store, toast, openModal, closeModal, print],
  );

  return (
    <PortalCtx.Provider value={value}>
      {children}
      {layer && createPortal(
        <div className="portal portal-layer">
          <div id="toast" role="status" aria-live="polite" className={toastOn ? "on" : ""}>{toastText}</div>
          {modal && (
            <div className="pt-modal" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
              <div className="card" role="dialog" aria-modal="true">
                <button type="button" className="x" aria-label="Close" onClick={closeModal}><Icon name="x" /></button>
                {modal}
              </div>
            </div>
          )}
          <div id="prt">{printNode}</div>
        </div>,
        layer,
      )}
    </PortalCtx.Provider>
  );
}
