import { notFound } from "next/navigation";

// Catch-all so that unknown URLs inside the public tree render the branded not-found.tsx (with header/footer) and a 404 status.
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export default function CatchAll() {
  notFound();
}
