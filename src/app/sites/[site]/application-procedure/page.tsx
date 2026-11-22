import type { SiteParams } from "@/lib/site";
import { redirect } from "next/navigation";
import { requireScholarshipSite } from "@/components/pages/meta";

/** ISR: static per site, regenerated at most every 3600s and on demand when the admin edits content (revalidateContent tags). */
export const revalidate = 3600;

/** Legacy URL: now part of the admission section. */
export default async function ApplicationProcedurePage({ params }: SiteParams) {
  await requireScholarshipSite((await params).site);
  redirect("/admission/process");
}
