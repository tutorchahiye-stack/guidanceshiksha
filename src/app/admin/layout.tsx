import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminProvider } from "@/components/admin/AdminProvider";
import "./admin.css";

export const metadata: Metadata = { title: { absolute: "Admin | Edu Platform" }, robots: { index: false, follow: false } };

/** Self-contained: renders a full-viewport overlay so the public shell (if any) is never visible. */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <AdminProvider>{children}</AdminProvider>;
}
