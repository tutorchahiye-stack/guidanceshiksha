import { redirect } from "next/navigation";
import { requireScholarshipSite } from "@/components/pages/meta";

/** Legacy URL: the exam pattern and syllabus now live in the examination portal. */
export default async function ExaminationPage() {
  await requireScholarshipSite();
  redirect("/portal/syllabus");
}
