"use client";

import { useState } from "react";
import { OneRow, PairRows } from "./AppForm";
import { ApiClientError, apiFetch } from "./api";
import { PAY_TABS } from "./constants";
import { usePortal } from "./context";
import { CardHead, FormError, onFormSubmit } from "./fields";
import { Icon } from "./Icon";
import { go, Redirect } from "./router";
import { val } from "./types";
import { formatRupees } from "./utils";

type Order = {
  gateway: "razorpay" | "mock"; orderId: string; amountPaise: number; currency: string; keyId?: string; checkoutUrl?: string;
  name: string; description: string; prefill: { name: string; email: string; contact: string };
};
type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpInstance = { open: () => void; on: (ev: string, cb: (r: { error?: { description?: string } }) => void) => void };
type RzpCtor = new (opts: Record<string, unknown>) => RzpInstance;

/** Razorpay Checkout.js, loaded only when the candidate actually pays. */
function loadRazorpay(): Promise<RzpCtor> {
  const w = window as unknown as { Razorpay?: RzpCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Payment window could not be loaded.")));
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection and try again."));
    document.head.appendChild(s);
  });
}

const METHOD_HELP: Record<string, string> = {
  upi: "Pay with any UPI app (Google Pay, PhonePe, Paytm, BHIM) on the secure payment page.",
  card: "Pay with a Visa, Mastercard or RuPay credit / debit card on the secure payment page.",
  nb: "Pay through your bank's net banking on the secure payment page.",
};

/** Payment: amount comes from the server (site fee). Razorpay Checkout when keys are configured, otherwise the dev mock checkout page. */
export function Payment() {
  const { store } = usePortal();
  const [method, setMethod] = useState("upi");
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const u = store.me();
  if (!u) return <Redirect to="login" />;
  if (!u.app.confirmed) return <Redirect to="preview" />;
  if (u.app.paid) return <Redirect to="thanks" />;
  const a = u.app;
  const fee = u.feePaise;
  const failure = a.lastPaymentFailure;

  const pay = async () => {
    setError(""); setProcessing(true);
    try {
      const o = await apiFetch<Order>("/api/payments/create-order", { method: "POST" });
      if (o.gateway === "mock" && o.checkoutUrl) { location.assign(o.checkoutUrl); return; }
      const Razorpay = await loadRazorpay();
      const rzp = new Razorpay({
        key: o.keyId, amount: o.amountPaise, currency: o.currency, name: o.name, description: o.description, order_id: o.orderId,
        prefill: o.prefill, theme: { color: "#0B2559" },
        handler: async (r: RzpResponse) => {
          try {
            await apiFetch("/api/payments/verify", { method: "POST", body: { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature } });
            await store.refresh();
            go("thanks");
          } catch (e) {
            setProcessing(false);
            setError((e instanceof Error ? e.message : "Verification failed.") + " If money was debited it will be confirmed automatically; please check your dashboard shortly.");
          }
        },
        modal: { ondismiss: () => setProcessing(false) },
      });
      rzp.on("payment.failed", (r) => { setProcessing(false); setError(r.error?.description || "Payment failed. Please try again."); });
      rzp.open();
    } catch (e) {
      setProcessing(false);
      if (e instanceof ApiClientError && e.status === 409) { await store.refresh().catch(() => undefined); go("thanks"); return; } // already paid (webhook / other tab)
      if (e instanceof ApiClientError && (e.details as { feeNotConfigured?: boolean } | undefined)?.feeNotConfigured) setError("The registration fee has not been configured yet. Please try again later.");
      else setError(e instanceof Error ? e.message : "Could not start the payment.");
    }
  };
  const submit = onFormSubmit(() => { void pay(); });

  return (
    <div className="pt-pgrid">
      <div className="card pt-card">
        <CardHead icon="wallet" title="Payment Summary" />
        <div className="pt-sum">
          <table className="af-tb"><tbody>
            <PairRows items={[["Candidate", u.name], ["Mobile", u.mobile]]} />
            <OneRow label="Course" value={`${val(a, "course")} – ${val(a, "inst")}`} />
            <OneRow label="Email" value={u.email} />
          </tbody></table>
          <table className="af-tb" style={{ marginTop: 12 }}><tbody>
            <tr><th>Registration Fee</th><td>{fee ? `₹ ${formatRupees(fee)}` : "Not configured"}</td></tr>
            <tr><th>Total Payable</th><td><b>{fee ? `₹ ${formatRupees(fee)}` : "—"}</b></td></tr>
          </tbody></table>
          <p className="pt-secure"><Icon name="shield" /> Secure payment. Your card / UPI details are entered only on the payment gateway, never on this site.</p>
        </div>
      </div>
      <div className="card pt-card">
        <CardHead icon="lock" title="Choose Payment Method" />
        <div className="pt-tabs" role="tablist" aria-label="Payment method">
          {PAY_TABS.map(([k, t]) => (
            <button key={k} type="button" role="tab" aria-selected={method === k} className={method === k ? "on" : ""} onClick={() => setMethod(k)}>{t}</button>
          ))}
        </div>
        <form className="enq nolead" onSubmit={submit}>
          <p className="pt-note full">{METHOD_HELP[method]}</p>
          {!fee && <p className="caution full" role="alert"><b>Fee not configured.</b> The registration fee for this site has not been set yet, so payment is not available right now.</p>}
          {failure && !error && <p className="caution full" role="alert">Your last payment attempt was not completed ({failure}). You have not been charged for it; please try again.</p>}
          <button className="btn full pulse" type="submit" disabled={processing || !fee}>{processing ? "Processing payment…" : fee ? <>Pay ₹ {formatRupees(fee)} <Icon name="arrow" /></> : "Payment unavailable"}</button>
          <FormError text={error} />
          <a className="pt-back full" href="#/preview">← Back to Preview</a>
        </form>
      </div>
    </div>
  );
}
