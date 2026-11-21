"use client";

import { useEffect, useSyncExternalStore } from "react";

/* Hash router (#/login, #/apply/2, #/dashboard/fees …) – same URLs as the original portal. */

const subscribe = (cb: () => void) => { addEventListener("hashchange", cb); return () => removeEventListener("hashchange", cb); };
const snapshot = () => location.hash;

export const go = (route: string) => { location.hash = "#/" + route; };

export function useHashRoute(): { route: string; param: string | undefined } {
  const hash = useSyncExternalStore(subscribe, snapshot, () => "");
  const [route, param] = (hash.slice(2) || "login").split("/");
  return { route, param };
}

/** Renders nothing and navigates (used for route guards). */
export function Redirect({ to }: { to: string }) {
  useEffect(() => { go(to); }, [to]);
  return null;
}
