import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { SessionProvider } from "@/components/admin/AdminProvider";
import { meDto } from "@/app/api/admin/_lib/me";
import { dbReady } from "@/server/db";
import { getAdminSession } from "@/server/auth/admin";
import type { Me } from "@/lib/rbac";

export const dynamic = "force-dynamic";

/** Server-side guard: no valid admin_session cookie (or no site access) means redirect before anything renders. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  await dbReady();
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const me = await meDto(session);
  if (!me.sites.length) redirect("/admin/login?e=noaccess");
  return (
    <SessionProvider me={me as unknown as Me}>
      <AdminShell>{children}</AdminShell>
    </SessionProvider>
  );
}
