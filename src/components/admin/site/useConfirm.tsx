"use client";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Modal } from "../ui";

type Ask = { title: string; body?: ReactNode; confirmLabel?: string; danger?: boolean };

/** `const [confirm, dialog] = useConfirm();` render `{dialog}` once, then `if (await confirm({ title: "Delete?", danger: true })) ...`. */
export function useConfirm(): [(a: Ask) => Promise<boolean>, ReactNode] {
  const [state, setState] = useState<Ask | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const ask = useCallback((a: Ask) => new Promise<boolean>((resolve) => { resolver.current = resolve; setState(a); }), []);
  const done = (v: boolean) => { resolver.current?.(v); resolver.current = null; setState(null); };
  const dialog = (
    <Modal
      open={!!state}
      onClose={() => done(false)}
      title={state?.title ?? ""}
      footer={
        <>
          <button type="button" className="a-btn" onClick={() => done(false)}>Cancel</button>
          <button type="button" className={`a-btn ${state?.danger ? "a-btn-danger" : "a-btn-primary"}`} style={state?.danger ? { borderColor: "var(--a-bad)" } : undefined} onClick={() => done(true)}>{state?.confirmLabel ?? "Confirm"}</button>
        </>
      }
    >
      {state?.body ? <div>{state.body}</div> : null}
    </Modal>
  );
  return [ask, dialog];
}
