import { redirect } from "next/navigation";
import { requireScholarshipSite } from "@/components/pages/meta";

/** Legacy URL: now part of the admission section. */
export default async function ApplicationProcedurePage() {
  await requireScholarshipSite();
  redirect("/admission/process");
}
