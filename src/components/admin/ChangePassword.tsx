"use client";
import { useState, type FormEvent } from "react";
import { api, errMsg } from "./api";
import { FormField, Modal, useToast } from "./ui";

export function ChangePassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next !== again) return setErr("The new passwords do not match.");
    setBusy(true); setErr("");
    try {
      await api("auth/change-password", { body: { currentPassword: cur, newPassword: next } });
      toast("Password changed. Other devices were signed out.");
      setCur(""); setNext(""); setAgain("");
      onClose();
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Change password" subtitle="At least 8 characters with letters and numbers"
      footer={<><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="submit" form="chpw" className="a-btn a-btn-primary" disabled={busy}>{busy ? "Saving..." : "Change password"}</button></>}>
      <form id="chpw" onSubmit={submit} className="flex flex-col gap-3">
        <FormField label="Current password">{(id) => <input id={id} className="a-input" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />}</FormField>
        <FormField label="New password">{(id) => <input id={id} className="a-input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />}</FormField>
        <FormField label="Repeat new password" error={err}>{(id) => <input id={id} className="a-input" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />}</FormField>
      </form>
    </Modal>
  );
}
