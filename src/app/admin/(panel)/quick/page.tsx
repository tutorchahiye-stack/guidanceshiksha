"use client";
import { PageHeader } from "@/components/admin/ui";
import { useAdmin } from "@/components/admin/AdminProvider";
import { QuickUpdates } from "@/components/admin/quick/QuickUpdates";

export default function QuickPage() {
  const { can } = useAdmin();
  if (!can("content", "view") && !can("leads", "view") && !can("colleges", "view")) {
    return (
      <div className="a-card mx-auto mt-10 max-w-md p-8 text-center">
        <p className="a-h2">You do not have access to this section</p>
        <p className="a-muted mt-1">Your role cannot edit website content or leads on the selected site.</p>
      </div>
    );
  }
  return (
    <>
      <PageHeader title="Quick Updates" subtitle="The most common daily changes, one click away" />
      <QuickUpdates full />
    </>
  );
}
