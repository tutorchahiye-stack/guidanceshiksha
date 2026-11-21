import Image from "next/image";
import { deptImage } from "@/lib/dept-images";

/** Department card header picture, fixed 3:2 (no layout shift), lazy. Renders nothing when the department has no picture. */
export function DeptImage({ dept, name, className = "dpt-im", sizes = "(max-width:600px) 100vw, 300px" }: { dept: string; name: string; className?: string; sizes?: string }) {
  const src = deptImage(dept);
  if (!src) return null;
  return (
    <div className={className}>
      <Image src={src} alt={name} width={600} height={400} sizes={sizes} loading="lazy" />
    </div>
  );
}
