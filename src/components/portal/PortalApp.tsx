"use client";

import { useEffect, useRef } from "react";
import { ApplicationSteps } from "./ApplicationSteps";
import { PortalProvider, usePortal } from "./context";
import { Dashboard } from "./Dashboard";
import { ForgotLoginId, ForgotPassword } from "./ForgotAccount";
import { Instructions } from "./Instructions";
import { Payment } from "./Payment";
import { Preview } from "./Preview";
import { Redirect, useHashRoute } from "./router";
import { SignIn } from "./SignIn";
import { SignUp } from "./SignUp";
import { ThankYou } from "./ThankYou";
import type { PortalSite } from "./types";
import { VerifyOtp } from "./VerifyOtp";

const GUARDED = ["apply", "preview", "payment", "thanks", "dashboard"];

function Routes() {
  const { store } = usePortal();
  const { route, param } = useHashRoute();
  const root = useRef<HTMLDivElement>(null);

  // Scroll the portal into view on every screen change (as the original did).
  useEffect(() => {
    const el = root.current;
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 110, behavior: "smooth" });
  }, [route, param]);

  if (store.status === "loading") return <div id="portal" className="portal" aria-busy="true"><p className="pt-note">Loading registration portal…</p></div>;

  const me = store.me();
  let view;
  if (GUARDED.includes(route) && !me) view = <Redirect to="login" />;
  else if (route === "login" && me) view = <Redirect to={me.app.paid ? "dashboard" : "apply/" + (me.app.step || 1)} />;
  else {
    switch (route) {
      case "forgot": view = <ForgotPassword />; break;
      case "forgotid": view = <ForgotLoginId />; break;
      case "instructions": view = <Instructions />; break;
      case "signup": view = <SignUp />; break;
      case "verify": view = <VerifyOtp />; break;
      case "apply": view = <ApplicationSteps step={param} />; break;
      case "preview": view = <Preview />; break;
      case "payment": view = <Payment />; break;
      case "thanks": view = <ThankYou />; break;
      case "dashboard": view = <Dashboard tab={param} />; break;
      default: view = <SignIn />;
    }
  }
  // key: every screen starts with fresh form state
  return <div id="portal" className="portal" ref={root} key={route + "/" + (param ?? "")}>{view}</div>;
}

/** Candidate portal (client; data comes from /api/student/* with an httpOnly cookie session, hash routes #/login, #/apply/1, …). */
export function PortalApp({ site }: { site: PortalSite }) {
  return <PortalProvider site={site}><Routes /></PortalProvider>;
}
