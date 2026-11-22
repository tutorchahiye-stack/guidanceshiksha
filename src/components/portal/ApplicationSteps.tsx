"use client";

import { useRef, type ComponentType } from "react";
import { usePortal } from "./context";
import { FLOW, type FlowKey } from "./flow";
import { go, Redirect } from "./router";
import { AcademicStep } from "./steps/AcademicStep";
import { AddressStep } from "./steps/AddressStep";
import { CourseStep } from "./steps/CourseStep";
import { DocumentsStep } from "./steps/DocumentsStep";
import { PersonalStep } from "./steps/PersonalStep";
import { StepFlowContext, type StepProps } from "./steps/StepShell";
import { val } from "./types";

/** Application steps after sign-up + instructions: course -> personal -> academic -> address -> documents (see flow.ts). */
const STEPS: Record<FlowKey, ComponentType<StepProps>> = { course: CourseStep, personal: PersonalStep, academic: AcademicStep, address: AddressStep, documents: DocumentsStep };

export function ApplicationSteps({ step }: { step?: string }) {
  const { store } = usePortal();
  const later = useRef(false);
  const u = store.me();
  if (!u) return <Redirect to="login" />;
  const a = u.app;
  if (a.paid) return <Redirect to="dashboard" />;
  // instructions come right after the account; people who already started (a course is saved) do not see them again
  if (!store.agreed()) {
    if (!val(a, "course")) return <Redirect to="instructions" />;
    store.setAgreed();
  }

  const total = FLOW.length;
  const n = Math.min(total, Math.max(1, Math.floor(+(step ?? 1)) || 1));
  const def = FLOW[n - 1];
  const Step = STEPS[def.key];

  /** Saves on the server (validated there too); resolves to an error message, or navigates on success. */
  const save: StepProps["save"] = async (patch) => {
    try {
      await store.saveStep(def.server, patch);
    } catch (e) {
      return e instanceof Error ? e.message : "Could not save. Please try again.";
    }
    if (later.current) { later.current = false; store.setFlash("Saved. You can continue your registration any time by signing in."); go("dashboard"); return; }
    go(n < total ? "apply/" + (n + 1) : "preview");
  };

  // key: remount the step (fresh form state) when the step number changes
  return (
    <StepFlowContext.Provider value={{ later }}>
      <Step key={n} n={n} total={total} app={a} save={save} />
    </StepFlowContext.Provider>
  );
}
