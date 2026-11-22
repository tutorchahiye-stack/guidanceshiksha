import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/app/portal.css";
import { env, isProd } from "@/server/env";
import { MockCheckout } from "./MockCheckout";

export const metadata: Metadata = { title: "Test Payment", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Simulated payment gateway page (development / staging only). Not available in production unless PAYMENTS_ALLOW_MOCK=1. */
export default async function MockPayPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  if (isProd() && !env.allowMockPayments) notFound();
  const { order } = await searchParams;
  return (
    <section>
      <div className="wrap cnt2">
        <div className="portal"><MockCheckout orderId={typeof order === "string" ? order : ""} /></div>
      </div>
    </section>
  );
}
