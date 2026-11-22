import { Suspense } from "react";
import type { Metadata } from "next";
import { SearchResults } from "@/components/layout/SearchResults";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

/** Client-side fuzzy search over the site index; static shell, query read in the browser. */
export default function SearchPage() {
  return (
    <div className="wrap" style={{ paddingTop: 20, paddingBottom: 40, minHeight: "50vh" }}>
      <Suspense fallback={null}><SearchResults /></Suspense>
    </div>
  );
}
