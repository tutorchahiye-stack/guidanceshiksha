export type SiteKey = "guidance" | "jee" | "cuet";

/**
 * Navigation item. `children` renders a dropdown; when any child has a `group`, the dropdown becomes a
 * multi-column mega menu (children are bucketed by `group` in first-seen order). A child's own `children`
 * (one level) are rendered as small inline links under it (e.g. B.Tech branches).
 */
export type NavItem = { label: string; href: string; children?: NavItem[]; group?: string; mega?: NavMega };

/** One link inside a mega-menu column. `sub` renders small inline pills under it (e.g. B.Tech branches). */
export type MegaLink = { label: string; href: string; sub?: { label: string; href: string }[] };
/** A titled column of a mega menu. `href` makes the title itself a link. */
export type MegaColumn = { title: string; href?: string; links: MegaLink[]; /** short helper line under the title */ hint?: string; /** render links as compact pill chips */ chips?: boolean; /** span the full width of the mega grid */ wide?: boolean; /** belongs to this tab (see NavMega.tabs) */ tab?: string };
/** Catalogue-style mega menu: titled columns plus a footer row of "view all" style links. */
export type NavMega = { columns: MegaColumn[]; /** optional tab strip (e.g. UG / PG); columns with a matching `tab` show under it */ tabs?: string[]; /** desktop grid columns (default: number of columns, max 4) */ cols?: number; foot?: { label: string; href: string }[] };

/**
 * What a site's menus, footer and course/college lists show. Department names match DB department titles
 * (e.g. "Engineering & Technology"); levels are "UG" | "PG" | "Diploma" | "PhD". Omit a field to allow everything.
 */
export type CatalogScope = { departments?: string[]; levels?: string[] };

/** Icon names available in components/ui/Icon.tsx */
export type IconName = string;

export type Cta = { label: string; href: string };
/** A deadline strip. `targetAt` = ISO date-time (omit for a plain announcement strip with no timer). Several can exist; the soonest upcoming one is shown. */
export type Countdown = { label: string; subtitle?: string; targetAt?: string; href: string; cta: string };
export type IconText = { icon: IconName; title: string; text: string };
/** `auto` replaces `value` with a live count from the colleges directory (hidden when the count is 0). */
export type Stat = { icon: IconName; value: string; label: string; auto?: "colleges" | "ipu" | "ncr-private" | "deemed" };
export type Testimonial = { name: string; role: string; text: string; todo?: boolean; rating?: number };
export type Faq = { q: string; a: string };
export type Programme = { title: string; desc: string; icon: IconName; href: string };
export type Category = { label: string; href: string; icon: IconName };
export type NoticeItem = { title: string; date?: string; href: string; summary?: string; source?: string };
/** Notices tab. `sources` = notice sources (Notice.source) shown here; `rest` = everything not claimed by another tab. `fallback` is shown when no live notice matches. */
export type NoticeTab = { label: string; sources?: string[]; rest?: boolean; fallback?: NoticeItem[]; viewAll?: Cta };
/** `logo` = "/institutes/<slug>.webp" (omit while no file exists: a text badge is shown). `slug` also links to /colleges/<slug> when a matching college exists. */
export type ParticipatingInstitute = { name: string; slug: string; logo?: string; url?: string; city?: string };
export type Heading = { title: string; subtitle?: string };

/** Home banner slide. Supply `image` (e.g. "/banners/admissions.jpg") later; without it a gradient placeholder with title/subtitle is drawn. */
export type Banner = {
  /** Desktop image, e.g. "/banners/banner-1-desktop.webp" (1920x600). */
  image?: string;
  /** Mobile image, e.g. "/banners/banner-1-mobile.webp" (800x1000). Falls back to `image`. */
  mobileImage?: string;
  alt: string;
  href: string;
  cta?: string;
  title?: string;
  subtitle?: string;
  tone?: "navy" | "red" | "green" | "blue";
};

/** Department card for the "Popular Courses" section. `slug` matches /courses#<slug> and /colleges?dept=<slug>. */
export type CourseDept = { slug: string; title: string; icon: IconName; courses: string[] };

/** Scholarship strip. Absolute href = external link (opens in a new tab). */
/** `image`/`mobileImage` (1200x240 / 800x300) replace the gradient strip with a picture and a CTA button; `alt` describes the picture. */
export type ScholarshipStrip = { name: string; text: string; href: string; cta: string; tone: "red" | "navy" | "green" | "blue"; icon?: IconName; image?: string; mobileImage?: string; alt?: string };

export type HomeContent = {
  /** Optional cross-promotion strip (e.g. a sibling consultancy), rendered at 3 points on the home page. */
  promo?: { name: string; text: string; cta: Cta; external?: boolean; /** counselling strip picture 1200x240 */ image?: string; /** 800x300 */ mobileImage?: string; alt?: string };
  /** Full-width banner slider (hero). */
  banners: Banner[];
  /** `date` = ISO string. TODO placeholder dates are marked in each site file. */
  countdown: { label: string; text: string; date?: string; cta: Cta };
  updates: { heading: Heading; enquiryTitle: string; enquirySubtitle: string; tabs: NoticeTab[] };
  about: { heading: Heading; paragraphs: string[]; highlights: string[]; cta: Cta; imageLabel: string; /** 800x600 picture shown instead of the placeholder */ image?: string };
  stats: Stat[];
  ipuHeading: Heading;
  ncrHeading: Heading;
  deemedHeading: Heading;
  coursesHeading: Heading;
  courseDepts: CourseDept[];
  stepsHeading: Heading;
  steps: IconText[];
  scholarshipHeading: Heading;
  scholarships: ScholarshipStrip[];
  testimonialsHeading: Heading;
  testimonials: Testimonial[];
  /** Participating Institutes (home strip + /participating-institutes). Only confirmed partners should be listed. */
  participatingInstitutes?: ParticipatingInstitute[];
  institutesHeading: Heading;
  newsHeading: Heading;
  socialHeading: Heading;
  faqHeading: Heading;
  faqs: Faq[];
  downloads: { label: string; href: string }[];
  contactHeading: Heading;
  finalCta: { title: string; text: string; primary: Cta; secondary?: Cta };
};

export type SiteConfig = {
  key: SiteKey;
  domain: string;                 // production domain (used by middleware host matching + SEO canonical)
  name: string;                   // brand name shown in header/footer
  shortName: string;              // logo letters / short brand
  tagline: string;
  theme: { navy: string; navyDark: string; accent: string; accent2: string; bg: string; blue?: string }; // CSS variable overrides
  seo: { title: string; description: string; keywords: string[]; ogImage?: string };
  contact: { phones: string[]; emails: string[]; whatsapp: string; offices: { label: string; address: string }[]; hours?: string; /** Google Maps link of the head office (a search link is generated from the address when omitted) */ mapUrl?: string; social: { name: string; url: string }[] };
  /** Restricts menus / footer programme lists / college lists to a slice of the catalogue (jee: engineering, cuet: UG). Omit = everything. */
  catalogScope?: CatalogScope;
  legalEntity: string;
  nav: NavItem[];
  disclaimer: string;

  /** Primary Registration / apply call to action */
  cta: { label: string; sub?: string; href: string };
  /** Short "about" blurb for footer + about pages */
  about: string;
  /** Footer "Explore Programmes" links */
  categories: Category[];
  programmes: Programme[];
  /** Course options offered in enquiry forms */
  enquiryCourses: string[];
  home: HomeContent;
  footer: { usefulLinks: NavItem[]; policies: NavItem[]; sisterSites?: { label: string; url: string }[] };
  /** Language for <html lang> */
  lang?: string;
};
