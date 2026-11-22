"use client";
import { MediaPicker } from "../media/MediaPicker";
import type { MediaAsset } from "../media/media-shared";

/** Image tile: pick/upload from the media library. Thin wrapper over MediaPicker with friendly defaults. */
export function ImageUpload({ value, onChange, label = "Image", help = "Choose from the library or upload a new picture.", folder, site, height = 140, disabled }: { value: string | null | undefined; onChange: (asset: MediaAsset | null) => void; label?: string; help?: string; folder?: string; site?: string; height?: number; disabled?: boolean }) {
  return <MediaPicker value={value} onChange={onChange} accept="image" label={label} help={help} folder={folder} site={site} height={height} disabled={disabled} />;
}
