"use client";
import { useEffect, type ReactNode } from "react";
import { Button } from "./Controls";
import { Modal } from "./Overlay";
import { Icon } from "./Icon";

/** Step indicator. Clicking a step calls onStep (omit for read-only). */
export function Stepper({ steps, current, onStep }: { steps: string[]; current: number; onStep?: (i: number) => void }) {
  return (
    <div>
      <ol className="a-steps m-0 list-none p-0" aria-label="Progress">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s} className="flex flex-1 items-center gap-2" style={{ minWidth: "fit-content" }}>
              <button type="button" className="a-step" data-state={state} aria-current={state === "current" ? "step" : undefined} disabled={!onStep} onClick={() => onStep?.(i)}>
                <span className="a-step-n">{state === "done" ? <Icon name="check" size={14} /> : i + 1}</span>{s}
              </button>
              {i < steps.length - 1 && <span className="a-step-bar" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      <div className="a-progress mt-2" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={current + 1}><i style={{ width: `${((current + 1) / steps.length) * 100}%` }} /></div>
    </div>
  );
}

/** Multi-step form shell: stepper on top, current step body, sticky Back / Next / Save footer. */
export function Wizard({ steps, step, onStep, children, onSave, saving, canNext = true, saveLabel = "Save", extra }: { steps: string[]; step: number; onStep: (i: number) => void; children: ReactNode; onSave: () => void; saving?: boolean; canNext?: boolean; saveLabel?: string; extra?: ReactNode }) {
  const last = step === steps.length - 1;
  return (
    <div className="a-card">
      <div className="p-4 pb-2"><Stepper steps={steps} current={step} onStep={onStep} /></div>
      <div className="p-4">{children}</div>
      <div className="a-wizard-foot">
        <Button variant="ghost" disabled={step === 0} onClick={() => onStep(step - 1)}>Back</Button>
        <div className="flex flex-wrap items-center gap-2">
          {extra}
          <Button variant={last ? "secondary" : "primary"} disabled={last || !canNext} onClick={() => onStep(step + 1)}>Next</Button>
          <Button variant="primary" loading={saving} onClick={onSave}>{saveLabel}</Button>
        </div>
      </div>
    </div>
  );
}

/** Confirm modal. Use for destructive or irreversible actions. */
export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", danger, loading, onConfirm, onCancel }: { open: boolean; title: string; message?: ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} footer={<><Button onClick={onCancel}>Cancel</Button><Button variant={danger ? "danger" : "primary"} className={danger ? "a-btn-danger-solid" : ""} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <div>{message}</div>
    </Modal>
  );
}

/** Warns before leaving the page while `dirty`. Returns nothing; just mount it. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
}

/** Page-number pager with optional page-size picker. `page` is 1-based. */
export function Pagination({ page, pageSize, total, onPage, onPageSize, sizes = [10, 25, 50, 100], loading }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; onPageSize?: (n: number) => void; sizes?: number[]; loading?: boolean }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[12.5px]">
      <span className="a-muted">{from}-{Math.min(total, page * pageSize)} of {total}{loading ? " (loading...)" : ""}</span>
      <div className="flex flex-wrap items-center gap-2">
        {onPageSize && (
          <label className="flex items-center gap-1.5 a-muted">Rows
            <select className="a-select" style={{ width: "auto", minHeight: 32 }} value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>{sizes.map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
        )}
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><Icon name="chevL" size={16} /></Button>
        <span>Page {page} / {pages}</span>
        <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><Icon name="chevR" size={16} /></Button>
      </div>
    </div>
  );
}
