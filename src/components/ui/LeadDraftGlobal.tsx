"use client";
import { useEffect } from "react";
import { attachLeadDraftGlobal } from "@/lib/use-lead-draft";
import { captureAttribution } from "@/lib/utm";

/**
 * Mount ONCE in the site shell (next to <TrackClicks />). Captures UTM / referrer attribution on every page and saves partial
 * entries of every `<form data-lead-form="form-key">` (present or added later, e.g. popups) as lead drafts, even if never submitted.
 * Renders nothing.
 */
export function LeadDraftGlobal() {
  useEffect(() => {
    captureAttribution();
    return attachLeadDraftGlobal();
  }, []);
  return null;
}
