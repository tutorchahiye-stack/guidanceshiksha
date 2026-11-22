"use client";

import { useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/components/portal/api";

type Info = { orderId: string; amountPaise: number; currency: string; status: string; applicationNo: string };

/** Fake hosted checkout: Pay (success) or Cancel (failure), then returns to the registration portal. */
export function MockCheckout({ orderId }: { orderId: string }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!orderId) { setError("Missing order."); return; }
    apiFetch<Info>(`/api/payments/mock-checkout?order=${encodeURIComponent(orderId)}`)
      .then(setInfo)
      .catch((e: unknown) => setError(e instanceof ApiClientError && e.status === 401 ? "Your session has expired. Please sign in again." : e instanceof Error ? e.message : "Could not load the order."));
  }, [orderId]);

  const finish = async (outcome: "success" | "failure") => {
    setBusy(true); setError("");
    try {
      const r = await apiFetch<{ redirect: string }>("/api/payments/mock-checkout", { method: "POST", body: { orderId, outcome } });
      location.assign(r.redirect);
    } catch (e) { setError(e instanceof Error ? e.message : "Payment failed."); setBusy(false); }
  };

  return (
    <div className="card pt-card pt-narrow" style={{ maxWidth: 520, margin: "0 auto" }}>
      <div className="pt-h"><h2>Test Payment Gateway</h2><span className="pt-tag">Dev only</span></div>
      <p className="caution">This is a simulated checkout. No real money is charged. Real payments use Razorpay when API keys are configured.</p>
      {info && (
        <table className="af-tb"><tbody>
          <tr><th>Application No.</th><td>{info.applicationNo || "—"}</td></tr>
          <tr><th>Order</th><td>{info.orderId}</td></tr>
          <tr><th>Amount</th><td><b>₹ {(info.amountPaise / 100).toLocaleString("en-IN")}</b></td></tr>
        </tbody></table>
      )}
      <div className="pt-act" style={{ marginTop: 16 }}>
        <button type="button" className="btn ghost" disabled={busy || !info} onClick={() => finish("failure")}>Simulate failure</button>
        <button type="button" className="btn pulse" disabled={busy || !info} onClick={() => finish("success")}>{busy ? "Processing…" : "Pay (simulate success)"}</button>
      </div>
      <p className="pt-err" role="alert" style={{ display: error ? "block" : "none" }}>{error}</p>
      <a className="pt-back" href="/registration#/payment">← Back to the portal</a>
    </div>
  );
}
