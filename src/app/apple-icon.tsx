import { getLiveSite } from "@/lib/content";
import { renderIcon } from "@/lib/seo/brand";

export const runtime = "nodejs";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  return renderIcon(await getLiveSite(), 180);
}
