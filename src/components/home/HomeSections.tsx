import type { SiteConfig } from "@/sites/types";
import { CountdownBanner, CountdownStrip } from "@/components/ui/CountdownBanner";
import { getSiteConfig } from "@/server/content/settings";
import { getYoutubeVideos } from "@/server/content/catalog";
import { getBanners, getDownloads, getFaqs, getPartnerInstitutes, getPosts, getTestimonials } from "@/server/content/site-content";
import { BannerSlider } from "./BannerSlider";
import { Ticker } from "@/components/layout/Ticker";
import { Motion } from "./Motion";
import type { TabData } from "./NoticeTabs";
import { shortCourse } from "./CoursesExplorer";
import { loadColleges, loadDepartments, loadEnquiryOptions, loadHeadOffice, loadHomeCountdown, loadNoticeTabs, type CollegeGroup } from "./data";
import {
  AboutSection, CollegeColumns, ContactSection, CoursesSection, FaqDownloadsSection, InstitutesSection, NewsSection,
  PromoStrip, ScholarshipSection, SocialSection, StepsSection, TestimonialsSection, UpdatesSection, YoutubeSection,
} from "./Sections";

const COLLEGE_TITLE: Record<string, { title: string; subtitle: string }> = {
  guidance: { title: "Explore Colleges", subtitle: "IPU affiliated, Delhi-NCR private and deemed universities. Details taken from official college websites." },
  jee: { title: "Top Engineering Colleges", subtitle: "B.Tech / B.E. colleges in IPU, Delhi-NCR private and deemed universities" },
  cuet: { title: "Top Colleges for UG Courses", subtitle: "Undergraduate colleges you can reach through CUET scores" },
};

/**
 * Renders the home page for any site. Static copy comes from site.home; editable content (settings, banners, notices,
 * colleges, courses, testimonials, partner institutes, posts, FAQs, downloads, countdowns, YouTube) comes from the database
 * through src/server/content with the static data as the fallback. JEE and CUET are scoped through site_settings.catalog_scope.
 */
export async function HomeSections({ site: base }: { site: SiteConfig }) {
  const key = base.key;
  const [site, banners, colleges, noticeTabs, testimonials, partners, posts, faqs, dls, countdown, depts, options, office, videos] = await Promise.all([
    getSiteConfig(key), getBanners(key), loadColleges(key), loadNoticeTabs(key, base.name), getTestimonials(key), getPartnerInstitutes(key), getPosts(key, undefined, 3), getFaqs(key), getDownloads(key),
    loadHomeCountdown(key), loadDepartments(key), loadEnquiryOptions(key), loadHeadOffice(), getYoutubeVideos(key, 8),
  ]);
  const h = site.home;

  const tabs: TabData[] = noticeTabs.map((t) => ({
    label: t.label, by: `Notices by ${t.by}`,
    items: t.items.slice(0, 4).map((n) => ({ title: n.title, date: n.date, href: n.url, source: n.source })),
    viewAll: { label: "View all", href: `/notices?tab=${t.id}` },
  }));

  const courseNames = depts.flatMap((d) => d.courses.slice(0, 2).map((c) => ({ label: shortCourse(c.name), href: c.slug ? `/colleges/course/${c.slug}` : "/courses" })));
  const tickerItems = [
    ...noticeTabs.flatMap((t) => t.items.slice(0, 2)).map((n) => ({ label: n.title, href: n.url })),
    ...courseNames.slice(0, 14).map((c) => ({ label: `${c.label} admissions open`, href: c.href })),
  ].slice(0, 20);

  const by = (g: CollegeGroup) => colleges.filter((c) => c.group === g);
  const readyDownloads = dls.filter((d) => d.ready).map((d) => ({ label: d.title, href: d.href ?? "/downloads" }));
  const downloads = readyDownloads.length ? readyDownloads : h.downloads;
  const brochure = readyDownloads.length ? readyDownloads : [{ label: "Download Brochure", href: "/downloads" }];
  const faqItems = faqs.map(({ q, a }) => ({ q, a }));
  const ct = COLLEGE_TITLE[key] ?? COLLEGE_TITLE.guidance;

  return (
    <>
      <BannerSlider banners={banners} />
      {countdown ? <CountdownStrip countdown={countdown} /> : <CountdownBanner {...h.countdown} />}
      <Ticker label="Latest" className="slim" items={tickerItems} />
      <UpdatesSection site={site} tabs={tabs} options={options} />
      <CoursesSection heading={h.coursesHeading} depts={depts} fallback={h.courseDepts} siteKey={key} />
      <AboutSection about={h.about} stats={h.stats} downloads={brochure} />
      <PromoStrip promo={h.promo} />
      <CollegeColumns
        title={ct.title} subtitle={ct.subtitle} focus={key === "guidance" ? undefined : "ipu-colleges"}
        columns={[
          { id: "ipu-colleges", heading: { title: "IPU Colleges", subtitle: h.ipuHeading.subtitle }, colleges: by("ipu"), viewAll: "/colleges?group=ipu" },
          { id: "ncr-colleges", heading: { title: "Delhi-NCR Private", subtitle: h.ncrHeading.subtitle }, colleges: by("ncr-private"), viewAll: "/colleges?group=ncr" },
          { id: "deemed-colleges", heading: { title: "Deemed Universities", subtitle: h.deemedHeading.subtitle }, colleges: by("deemed"), viewAll: "/colleges?group=deemed" },
        ]}
      />
      <StepsSection items={h.steps} heading={h.stepsHeading} />
      <ScholarshipSection heading={h.scholarshipHeading} strips={h.scholarships} />
      <PromoStrip promo={h.promo} />
      <TestimonialsSection items={testimonials} heading={h.testimonialsHeading} />
      <InstitutesSection heading={h.institutesHeading} items={partners} known={colleges.map((c) => c.href.replace("/colleges/", ""))} />
      <YoutubeSection videos={videos} />
      <NewsSection heading={h.newsHeading} posts={posts} />
      <SocialSection heading={h.socialHeading} social={site.contact.social} />
      <PromoStrip promo={h.promo} />
      <FaqDownloadsSection heading={h.faqHeading} faqs={faqItems} downloads={downloads} />
      <ContactSection site={site} office={office} options={options} />
      <Motion />
    </>
  );
}
