"use client";
import Image from "next/image";
import { useState } from "react";
import type { SiteKey } from "@/sites/types";

/** Logo files are tightly trimmed (no padding), 240px high; width follows each logo's own aspect ratio. */
const LOGO_DIMS: Record<SiteKey, [number, number]> = { guidance: [1004, 240], jee: [509, 240], cuet: [920, 240] };
export const logoSrc = (key: SiteKey, white?: boolean) => `/brand/${key}_brand/${key}-logo${white ? "-white" : ""}.webp`;

/**
 * Logo image (next/image, intrinsic size from LOGO_DIMS). `height` = visible mark height in px; omit it to size via the `--lh` CSS variable (default 40px, set per context in CSS).
 * `white` = light artwork for dark backgrounds. On load failure renders `fallback` (the text logo).
 */
export function LogoImage({ siteKey, name, white, height, priority, fallback }: {
  siteKey: SiteKey; name: string; white?: boolean; height?: number; priority?: boolean; fallback?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback ?? <span>{name}</span>}</>;
  return (
    <span className="lgi" style={height ? { ["--lh" as string]: `${height}px` } : undefined}>
      <Image src={logoSrc(siteKey, white)} alt={name} width={LOGO_DIMS[siteKey][0]} height={LOGO_DIMS[siteKey][1]} sizes={`${Math.ceil((height ?? 56) * (LOGO_DIMS[siteKey][0] / LOGO_DIMS[siteKey][1]) * 2)}px`} priority={priority} onError={() => setFailed(true)} />
    </span>
  );
}

