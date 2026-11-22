"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type T = { id: number; msg: string; tone: "ok" | "bad" | "info" };
type Push = ((msg: string, tone?: T["tone"]) => void);
const Ctx = createContext<Push>(() => {});
/** `toast("Saved")`; tone defaults to success, or "bad" when the text looks like an error. */
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback<Push>((msg, tone) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, msg, tone: tone ?? (/fail|error|could not|cannot|invalid|denied/i.test(msg) ? "bad" : "ok") }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="a-toast-wrap fixed bottom-4 left-3 right-3 z-[80] flex flex-col items-center gap-2 sm:left-auto sm:right-4 sm:items-end">
        {items.map((t) => (
          <div key={t.id} className="a-toast max-w-full" style={{ borderLeft: `4px solid ${t.tone === "bad" ? "var(--a-bad)" : t.tone === "info" ? "var(--a-info)" : "var(--a-ok)"}` }}>{t.msg}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
