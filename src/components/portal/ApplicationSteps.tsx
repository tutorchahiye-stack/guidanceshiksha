"use client";

import type { ComponentType } from "react";
import { usePortal } from "./context";
import { go, Redirect } from "./router";
import { AcademicStep } from "./steps/AcademicStep";
import { AddressStep } from "./steps/AddressStep";
import { CourseStep } from "./steps/CourseStep";
import { DocumentsStep } from "./steps/DocumentsStep";
import type { StepProps } from "./steps/StepShell";

/** The four application steps (same order as the original): address → academic → course → documents. */
const STEPS: ComponentType<StepProps>[] = [AddressStep, AcademicStep, CourseStep, DocumentsStep];

export function ApplicationSteps({ step }: { step?: string }) {
  const { store } = usePortal();
  const u = store.me();
  if (!u) return <Redirect to="login" />;
  const a = u.app;
  if (a.paid) return <Redirect to="dashboard" />;

  const total = STEPS.length;
  const n = Math.min(total, Math.max(1, Math.floor(+(step ?? 1)) || 1));
  const Step = STEPS[n - 1];

  /** Saves on the server (validated there too); resolves to an error message, or navigates on success. */
  const save: StepProps["save"] = async (patch) => {
    try {
      await store.saveStep(n, patch);
    } catch (e) {
      return e instanceof Error ? e.message : "Could not save. Please try again.";
    }
    go(n < total ? "apply/" + (n + 1) : "preview");
  };

  // key: remount the step (fresh form state) when the step number changes
  return <Step key={n} n={n} total={total} app={a} save={save} />;
}
