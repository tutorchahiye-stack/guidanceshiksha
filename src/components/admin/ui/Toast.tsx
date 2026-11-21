"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type T = { id: number; msg: string };
const Ctx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, msg }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="fixed bottom-4 left-3 right-3 z-[80] flex flex-col items-center gap-2 sm:left-auto sm:right-4 sm:items-end">
        {items.map((t) => (
          <div key={t.id} className="a-toast max-w-full">{t.msg}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
