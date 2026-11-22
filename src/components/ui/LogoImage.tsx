"use client";
import Image from "next/image";
import { useState } from "react";
import type { SiteKey } from "@/sites/types";

/** Logo files are 1200x400 with transparent padding; the visible mark occupies x 86..1158, y 115..301. */
export const logoSrc = (key: SiteKey, white?: boolean) => `/brand/${key}_brand/${key}-logo${white ? "-white" : ""}.webp`;

/**
 * Cropped logo image (next/image, explicit 1200x400 intrinsic size). `height` = visible mark height in px; omit it to size via the `--lh` CSS variable (default 40px, set per context in CSS).
 * `white` = light artwork for dark backgrounds. On load failure renders `fallback` (the text logo).
 */
export function LogoImage({ siteKey, name, white, height, priority, fallback }: {
  siteKey: SiteKey; name: string; white?: boolean; height?: number; priority?: boolean; fallback?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback ?? <span>{name}</span>}</>;
  return (
    <span className="lgi" style={height ? { ["--lh" as string]: `${height}px` } : undefined}>
      <Image src={logoSrc(siteKey, white)} alt={name} width={1200} height={400} sizes={`${Math.ceil((height ?? 48) * 6)}px`} priority={priority} onError={() => setFailed(true)} />
    </span>
  );
}
