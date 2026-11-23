type L = { slug: string; level?: string };

/** PG exams: slug says pg, or the level text mentions postgraduate / PG / MBA / LL.M. */
export const isPgExam = (e: L) => /(^|-)pg(-|$)/.test(e.slug) || /postgrad|\bPG\b|MBA|LL\.?M/i.test(e.level ?? "");
/** UG exams: everything that is not PG-only (exams for both levels show in both lists). */
export const isUgExam = (e: L) => !isPgExam(e) || /undergrad|\bUG\b/i.test(e.level ?? "");
