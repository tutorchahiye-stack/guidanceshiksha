import type { SiteKey } from "@/sites/types";

/** Site info passed from the server wrapper page to the client portal. */
export type PortalSite = {
  key: SiteKey;
  name: string;
  shortName: string;
  tagline: string;
  legalEntity: string;
  email: string;
  phone: string;
  address: string;
};

/** A document uploaded by the candidate. `ok` = candidate ticked "I have checked this document"; `status` = admin verification. */
export type DocEntry = { name: string; ok: boolean; url?: string; mime?: string | null; size?: number | null; status?: "pending" | "verified" | "rejected" | string; remarks?: string | null; id?: string };
export type Docs = Record<string, DocEntry>;

/** Application data as served by /api/student/me: form fields are flat (like the original), plus flow state derived by the server. */
export interface Application {
  step?: number;
  /** Submitted (preview confirmed). */
  confirmed?: boolean;
  paid?: boolean;
  admitted?: boolean;
  appNo?: string;
  txn?: string;
  receiptNo?: string;
  amountPaise?: number | null;
  date?: string;
  method?: string;
  payInfo?: string;
  enrol?: string;
  status?: string;
  statusLabel?: string;
  remarks?: string | null;
  verified?: boolean;
  lastPaymentStatus?: string | null;
  lastPaymentFailure?: string | null;
  /** Published by the admin (null until released). */
  admitCard?: string | null;
  result?: string | null;
  docs?: Docs;
  [field: string]: unknown;
}

export type PortalPayment = {
  id: string; orderId: string; txnId: string | null; amountPaise: number; status: string; receiptNo: string | null;
  paidAt: string | null; gateway: string; purpose: string; failureReason: string | null; createdAt: string;
};
export type PortalNotice = { id: string; title: string; category: string; source: string; url: string; summary: string | null; publishedAt: string };

/** Response of /api/student/me (and login / verify-otp). */
export type PortalState = {
  user: { name: string; father: string; mother: string; dob: string; gender: string; mobile: string; email: string; mobileVerified: boolean; emailVerified: boolean };
  app: Application;
  fee: { paise: number | null };
  payments: PortalPayment[];
  notices: PortalNotice[];
};

export type User = {
  name: string;
  father: string;
  mother: string;
  dob: string;
  gender: string;
  mobile: string;
  email: string;
  mobileVerified: boolean;
  emailVerified: boolean;
  app: Application;
  /** Registration fee from the database (null = admin has not configured it). */
  feePaise: number | null;
  payments: PortalPayment[];
  notices: PortalNotice[];
};

export type FormValues = Record<string, string>;

/** Read a string field from an application. */
export const val = (a: Application, k: string): string => (typeof a[k] === "string" ? (a[k] as string) : "");
