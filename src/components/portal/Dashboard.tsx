"use client";

import type { ComponentType } from "react";
import { durationYears } from "@/data/programmes";
import { usePortal } from "./context";
import {
  CoursePanel, DocsPanel, FeeReceiptPanel, FeesPanel, FinesPanel, HomePanel, NoticesPanel, PasswordPanel, ProfilePanel, ResultsPanel,
  type PanelProps,
} from "./DashboardPanels";
import { Icon, type IconName } from "./Icon";
import { go, Redirect } from "./router";
import { val } from "./types";

const PANELS: Record<string, ComponentType<PanelProps>> = {
  home: HomePanel, profile: ProfilePanel, docs: DocsPanel, fee: FeeReceiptPanel, pwd: PasswordPanel,
  notice: NoticesPanel, course: CoursePanel, fees: FeesPanel, results: ResultsPanel, fines: FinesPanel,
};

type NavItem = [key: string, label: string, icon: IconName];
const NAV_ADMITTED: NavItem[] = [["home", "Dashboard", "home"], ["profile", "Candidate Profile", "user"], ["course", "Course & Enrolment", "cap"], ["fees", "Fee Payment", "wallet"],
  ["results", "Results", "award"], ["fines", "Fines & Dues", "alert"], ["notice", "Notices", "bell"], ["docs", "Documents", "filecheck"], ["pwd", "Change Password", "lock"]];
const NAV_APPLICANT: NavItem[] = [["home", "Dashboard", "home"], ["profile", "Candidate Profile", "user"], ["docs", "Uploaded Documents", "filecheck"],
  ["fee", "Fee Payment Details", "wallet"], ["pwd", "Change Password", "lock"]];

/** Candidate dashboard (real data from the server). The admitted view appears once the admin marks the application as admitted. */
export function Dashboard({ tab = "home" }: { tab?: string }) {
  const { store, site } = usePortal();
  const u = store.me();
  if (!u) return <Redirect to="login" />;
  const a = u.app;
  const adm = !!a.admitted;
  const years = durationYears(val(a, "course"));
  const nav = adm ? NAV_ADMITTED : NAV_APPLICANT;
  const Panel = PANELS[tab] ?? HomePanel;

  return (
    <>
      <div className="pt-top">
        <span className="pt-who"><span className="pt-av" aria-hidden="true">{u.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span><b>{u.name}</b></span>
        <span><b>{adm ? "Enrolment No." : "Application No."}</b> {adm ? a.enrol : a.appNo || "—"}</span>
        <button type="button" className="btn ghost" onClick={() => { void store.signOut().then(() => go("login")); }}>Logout</button>
      </div>
      <div className="dash">
        <aside>
          <nav className="card pt-nav" aria-label="Available services">
            <h3>Available Services</h3>
            {nav.map(([k, t, i]) => <a key={k} href={`#/dashboard/${k}`} className={k === tab ? "on" : ""} aria-current={k === tab ? "page" : undefined}><Icon name={i} /> {t}</a>)}
          </nav>
          <div className="card pt-nav"><h3>Verify Mobile No. &amp; Email Id</h3><p><Icon name="check" /> Mobile Number {u.mobileVerified ? "Verified" : "Registered"}</p><p><Icon name="check" /> Email Id Registered</p></div>
          <div className="card pt-nav">
            <h3>Contact Us</h3>
            {site.email && <p><Icon name="mail" /> {site.email}</p>}
            {site.phone && <p><Icon name="phone" /> {site.phone}</p>}
            {site.address && <p><Icon name="pin" /> {site.address}</p>}
          </div>
        </aside>
        <section className="card pt-main"><Panel user={u} adm={adm} years={years} /></section>
      </div>
    </>
  );
}
