"use client";
import { Badge, label, type Tone } from "./ui";
import { SITE_DOT } from "./AdminProvider";
import { useAdmin } from "./AdminProvider";
import type { SiteKey } from "@/lib/rbac";

export const SHORT: Record<string, string> = { guidance: "GS", jee: "JEE", cuet: "CUET" };

/** `site` null = content shared by all sites. */
export function SiteBadge({ site }: { site: string | null | undefined }) {
  if (!site) return <Badge tone="neutral">All sites</Badge>;
  return <Badge dot={SITE_DOT[site as SiteKey]}>{SHORT[site] ?? site}</Badge>;
}
export function SiteName({ site }: { site: string | null | undefined }) {
  return <>{useAdmin().siteName(site)}</>;
}

const LEAD: Record<string, Tone> = { new: "info", contacted: "neutral", interested: "accent", follow_up: "warn", converted: "ok", not_interested: "bad", invalid: "bad", duplicate: "neutral" };
export const LeadBadge = ({ s }: { s: string }) => <Badge tone={LEAD[s] ?? "neutral"}>{label(s)}</Badge>;

export const APP_LABEL: Record<string, string> = { new: "New", docs_pending: "Docs pending", verified: "Verified", payment_done: "Payment done", admitted: "Admitted", rejected: "Rejected" };
export const APP_FLOW = ["new", "docs_pending", "verified", "payment_done", "admitted", "rejected"] as const;
const APP: Record<string, Tone> = { new: "info", docs_pending: "warn", verified: "accent", payment_done: "accent", admitted: "ok", rejected: "bad" };
export const AppBadge = ({ s }: { s: string }) => <Badge tone={APP[s] ?? "neutral"}>{APP_LABEL[s] ?? label(s)}</Badge>;

const PAY: Record<string, Tone> = { paid: "ok", pending: "warn", created: "neutral", failed: "bad", refunded: "neutral" };
export const PayBadge = ({ s }: { s: string }) => <Badge tone={PAY[s] ?? "neutral"}>{label(s)}</Badge>;

const CS: Record<string, Tone> = { published: "ok", scheduled: "info", draft: "neutral", archived: "warn" };
export const ContentBadge = ({ s }: { s: string }) => <Badge tone={CS[s] ?? "neutral"}>{label(s)}</Badge>;

const DOC: Record<string, Tone> = { pending: "neutral", verified: "ok", rejected: "bad" };
export const DocBadge = ({ s }: { s: string }) => <Badge tone={DOC[s] ?? "neutral"}>{label(s)}</Badge>;
