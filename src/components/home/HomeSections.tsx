import type { SiteConfig } from "@/sites/types";
import { CountdownBanner } from "@/components/ui/CountdownBanner";
import { getSiteConfig } from "@/server/content/settings";
import { getBanners, getDownloads, getFaqs, getPartnerInstitutes, getPosts, getTestimonials } from "@/server/content/site-content";
import { BannerSlider } from "./BannerSlider";
import type { TabData } from "./NoticeTabs";
import { loadColleges, loadNotices, type CollegeGroup } from "./data";
import {
  AboutSection, CollegeGroupSection, ContactSection, CoursesSection, FaqDownloadsSection, InstitutesSection, NewsSection,
  PromoStrip, ScholarshipSection, SocialSection, StatsSection, StepsSection, TestimonialsSection, UpdatesSection,
} from "./Sections";

/**
 * Renders the home page for any site. Static copy comes from site.home; editable content (settings, banners, notices,
 * colleges, testimonials, partner institutes, posts, FAQs, downloads) comes from the database through
 * src/server/content with the static data as the fallback.
 */
export async function HomeSections({ site: base }: { site: SiteConfig }) {
  const key = base.key;
  const [site, banners, colleges, live, testimonials, partners, posts, faqs, dls] = await Promise.all([
    getSiteConfig(key), getBanners(key), loadColleges(), loadNotices(key), getTestimonials(key), getPartnerInstitutes(key), getPosts(key, undefined, 3), getFaqs(key), getDownloads(key),
  ]);
  const h = site.home;

  // Notices tabs: explicit `sources` claim notices; the `rest` tab gets everything unclaimed.
  const claimed = new Set(h.updates.tabs.flatMap((t) => t.sources ?? []));
  const tabs: TabData[] = h.updates.tabs.map((t) => {
    const match = t.rest ? live.filter((n) => !claimed.has(n.source ?? "")) : live.filter((n) => (t.sources ?? []).includes(n.source ?? ""));
    const items = (match.length ? match : t.fallback ?? []).slice(0, 8);
    return { label: t.label, items, viewAll: t.viewAll };
  });

  const counts: Record<CollegeGroup | "colleges", number> = {
    colleges: colleges.length,
    ipu: colleges.filter((c) => c.group === "ipu").length,
    "ncr-private": colleges.filter((c) => c.group === "ncr-private").length,
    deemed: colleges.filter((c) => c.group === "deemed").length,
  };
  const stats = h.stats
    .filter((s) => !s.auto || counts[s.auto] > 0)
    .map((s) => (s.auto ? { ...s, value: `${counts[s.auto]}+` } : s));

  const by = (g: CollegeGroup) => colleges.filter((c) => c.group === g);
  const readyDownloads = dls.filter((d) => d.ready).map((d) => ({ label: d.title, href: d.href ?? "/downloads" }));
  const downloads = readyDownloads.length ? readyDownloads : h.downloads;
  const faqItems = faqs.map(({ q, a }) => ({ q, a }));

  return (
    <>
      <BannerSlider banners={banners} />
      <CountdownBanner {...h.countdown} />
      <UpdatesSection site={site} tabs={tabs} />
      <AboutSection about={h.about} />
      <PromoStrip promo={h.promo} />
      <StatsSection items={stats} />
      <CollegeGroupSection id="ipu-colleges" heading={h.ipuHeading} colleges={by("ipu")} viewAll="/colleges?group=ipu" />
      <CollegeGroupSection id="ncr-colleges" heading={h.ncrHeading} colleges={by("ncr-private")} viewAll="/colleges?group=ncr" alt />
      <CollegeGroupSection id="deemed-colleges" heading={h.deemedHeading} colleges={by("deemed")} viewAll="/colleges?group=deemed" />
      <CoursesSection heading={h.coursesHeading} depts={h.courseDepts} />
      <StepsSection items={h.steps} heading={h.stepsHeading} />
      <ScholarshipSection heading={h.scholarshipHeading} strips={h.scholarships} />
      <PromoStrip promo={h.promo} />
      <TestimonialsSection items={testimonials} heading={h.testimonialsHeading} />
      <InstitutesSection heading={h.institutesHeading} items={partners} known={colleges.map((c) => c.href.replace("/colleges/", ""))} />
      <NewsSection heading={h.newsHeading} posts={posts} />
      <SocialSection heading={h.socialHeading} social={site.contact.social} />
      <PromoStrip promo={h.promo} />
      <FaqDownloadsSection heading={h.faqHeading} faqs={faqItems} downloads={downloads} />
      <ContactSection site={site} />
    </>
  );
}
