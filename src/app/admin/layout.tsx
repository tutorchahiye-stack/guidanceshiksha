import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminProvider } from "@/components/admin/AdminProvider";
import { inter, poppins } from "@/lib/fonts";
import "@/app/globals.css";
import "./admin.css";

export const metadata: Metadata = { title: { absolute: "Guidance Shiksha Admin" }, robots: { index: false, follow: false } };

/**
 * ROOT layout of the admin tree (separate from the public tree at src/app/sites/[site]). Always dynamic (cookie auth),
 * self-contained: renders a full-viewport overlay. Default theme variables come from globals.css.
 */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${poppins.variable}`}>
      <body>
        <AdminProvider>{children}</AdminProvider>
      </body>
    </html>
  );
}
