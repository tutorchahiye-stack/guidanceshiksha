import { ApiResult, route } from "@/server/api";
import { getDepartmentsScoped } from "@/server/content/catalog";
import type { SiteKey } from "@/server/db/enums";

const CACHE = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600", Vary: "Host, x-site" };

/** Course picker data for the registration: departments of the current site's catalog scope with their courses (level, duration, code). */
export const GET = route({}, async ({ site }) => {
  const deps = await getDepartmentsScoped(site.key as SiteKey);
  return new ApiResult(
    deps.map((d) => ({ slug: d.slug, title: d.title, eligibility: d.eligibility, courses: d.courses.map((c) => ({ name: c.name, shortName: c.shortName ?? null, level: c.level, duration: c.duration ?? null, code: c.code ?? null, stream: c.stream ?? null })) })),
    { headers: CACHE },
  );
});
