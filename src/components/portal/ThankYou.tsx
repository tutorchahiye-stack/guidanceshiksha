"use client";

import { DocActions } from "./AppForm";
import { usePortal } from "./context";
import { Icon } from "./Icon";
import { Redirect } from "./router";
import { formatRupees } from "./utils";

/** Payment success screen with application number, transaction id and downloads. */
export function ThankYou() {
  const { store } = usePortal();
  const u = store.me();
  if (!u) return <Redirect to="login" />;
  if (!u.app.paid) return <Redirect to="payment" />;
  const a = u.app;
  return (
    <div className="card pt-card pt-wide pt-thanks">
      <span className="ib big"><Icon name="check" /></span>
      <h2>Payment Successful – Thank You, {u.name}!</h2>
      <p>Your application has been submitted successfully.</p>
      <div className="pt-ids">
        <div><span>Application No.</span><b>{a.appNo}</b></div>
        <div><span>Transaction Id</span><b>{a.txn}</b></div>
        <div><span>Receipt No.</span><b>{a.receiptNo}</b></div>
        <div><span>Amount Paid</span><b>₹ {formatRupees(a.amountPaise ?? 0)}</b></div>
      </div>
      <p className="pt-mailed"><Icon name="mail" /> A confirmation email with your fee receipt is being sent to <b>{u.email}</b>. You can also download it below at any time.</p>
      <DocActions kind="form" label="Application" user={u} />
      <DocActions kind="slip" label="Fee Receipt" user={u} />
      <div className="pt-act c"><a className="btn" href="#/dashboard">Go to Dashboard <Icon name="arrow" /></a></div>
    </div>
  );
}
