"use client";
import { MediaLibrary } from "@/components/admin/media/MediaLibrary";
import { useAdmin } from "@/components/admin/AdminProvider";

export default function MediaPage() {
  const { can } = useAdmin();
  if (!can("content", "view") && !can("settings", "view") && !can("colleges", "view")) {
    return (
      <div className="a-card mx-auto mt-10 max-w-md p-8 text-center">
        <p className="a-h2">You do not have access to this section</p>
        <p className="a-muted mt-1">Your role cannot manage files on the selected site.</p>
      </div>
    );
  }
  return <MediaLibrary />;
}
