import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

const ext = (h: string) => /^https?:/.test(h);

/** Promo strip made of a picture (desktop 1200x240, mobile 800x300) with a CTA button over its calm lower-left area. The whole strip is one link. */
export function ImageStrip({ href, image, mobileImage, alt, cta }: { href: string; image: string; mobileImage?: string; alt: string; cta: string }) {
  const inner = (
    <>
      <picture>
        {mobileImage && <source media="(max-width: 767px)" srcSet={mobileImage} width={800} height={300} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={alt} width={1200} height={240} loading="lazy" decoding="async" />
      </picture>
      <span className="btn yel ist-cta">{cta} <Icon n="arrow" /></span>
    </>
  );
  return ext(href)
    ? <a className="ist" href={href} target="_blank" rel="noopener noreferrer">{inner}</a>
    : <Link className="ist" href={href}>{inner}</Link>;
}
