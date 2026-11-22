"use client";
import { useState } from "react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { api, errMsg } from "@/components/admin/api";
import { Modal, useToast } from "@/components/admin/ui";

type Report = { total: number; valid: number; duplicates: number; imported: number; dryRun: boolean; error?: string; invalid: { line: number; name: string; mobile: string; problems: string[] }[]; sample?: { name: string; mobile: string | null; course: string }[] };

/** CSV import with a mandatory dry run: check the file first, then import. */
export function ImportModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const { sites, site, me } = useAdmin();
  const toast = useToast();
  const writable = me.sites.filter((s) => sites.includes(s.key));
  const [siteKey, setSiteKey] = useState("");
  const [csv, setCsv] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const key = siteKey || (site !== "all" ? site : writable[0]?.key ?? "");

  const run = async (dryRun: boolean) => {
    setBusy(true);
    try {
      const r = await api<Report>("leads/import", { body: { siteKey: key, csv, dryRun } });
      setReport(r.data);
      if (!dryRun) { toast(`Imported ${r.data.imported} leads`); onDone(); setCsv(""); setReport(null); }
    } catch (e) { toast(errMsg(e)); }
    setBusy(false);
  };
  const onFile = async (f: File | undefined) => { if (f) { setCsv(await f.text()); setReport(null); } };

  return (
    <Modal open={open} onClose={onClose} title="Import leads from CSV" subtitle="Columns: name, mobile, email, city, course, source, message, utm source / medium / campaign"
      footer={<><button type="button" className="a-btn" onClick={onClose}>Close</button>
        <button type="button" className="a-btn" disabled={busy || !csv} onClick={() => void run(true)}>Check file (dry run)</button>
        <button type="button" className="a-btn a-btn-primary" disabled={busy || !report || report.dryRun === false || !report.valid || !!report.error} onClick={() => void run(false)}>Import {report?.valid ?? 0} leads</button></>}>
      <div className="flex flex-col gap-3">
        <label className="a-label">Site
          <select className="a-select mt-1" value={key} onChange={(e) => setSiteKey(e.target.value)}>{writable.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select>
        </label>
        <label className="a-label">CSV file<input type="file" accept=".csv,text/csv" className="a-input mt-1" onChange={(e) => void onFile(e.target.files?.[0])} /></label>
        <label className="a-label">or paste CSV<textarea className="a-textarea mt-1" rows={5} value={csv} onChange={(e) => { setCsv(e.target.value); setReport(null); }} placeholder={"name,mobile,email,course\nAsha,9876543210,asha@example.com,BBA"} /></label>
        {report && (
          <div className="a-card p-2.5" role="status">
            {report.error ? <p style={{ color: "var(--a-bad)" }}>{report.error}</p> : (
              <>
                <p><b>{report.total}</b> rows: <b>{report.valid}</b> valid, <b>{report.invalid.length}</b> invalid, <b>{report.duplicates}</b> duplicates (imported as duplicates).</p>
                {report.invalid.length > 0 && <ul className="mt-2 text-[12.5px]">{report.invalid.slice(0, 10).map((r) => <li key={r.line}>Line {r.line}: {r.name || "(no name)"} - {r.problems.join(", ")}</li>)}</ul>}
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
