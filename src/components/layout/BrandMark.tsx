"use client";
import Image from "next/image";
import { useState } from "react";
import type { SiteKey } from "@/sites/types";

/** Square brand icon (public/brand/<site>_brand/<site>-icon.webp). Renders nothing when the file is missing, so the text brand name stands alone. */
export function BrandMark({ siteKey, size = 56 }: { siteKey: SiteKey; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <Image className="ft-mark" src={`/brand/${siteKey}_brand/${siteKey}-icon.webp`} alt="" width={size} height={size} onError={() => setFailed(true)} />;
}
