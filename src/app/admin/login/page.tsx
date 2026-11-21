import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { dbReady } from "@/server/db";
import { getAdminSession } from "@/server/auth/admin";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await dbReady();
  if (await getAdminSession()) redirect("/admin");
  const { e } = await searchParams;
  return <LoginForm notice={e === "noaccess" ? "Your account has no site access yet. Ask a Super Admin." : undefined} />;
}
