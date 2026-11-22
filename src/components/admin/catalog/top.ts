/**
 * "Top course" flag + order. The courses table has no dedicated column, so it is kept as one reserved alias tag
 * ("@top:<order>") inside courses.aliases. Pure helpers shared by the admin API and UI; real aliases never start with "@".
 */
export const TOP_PREFIX = "@top";
export const topOf = (aliases: string[] | null | undefined): { isTop: boolean; order: number } => {
  const t = (aliases ?? []).find((a) => a === TOP_PREFIX || a.startsWith(`${TOP_PREFIX}:`));
  if (!t) return { isTop: false, order: 0 };
  const n = Number(t.split(":")[1]);
  return { isTop: true, order: Number.isFinite(n) ? n : 0 };
};
export const plainAliases = (aliases: string[] | null | undefined): string[] => (aliases ?? []).filter((a) => !a.startsWith("@"));
export const withTop = (aliases: string[] | null | undefined, isTop: boolean, order: number): string[] => [
  ...plainAliases(aliases),
  ...((aliases ?? []).filter((a) => a.startsWith("@") && !a.startsWith(TOP_PREFIX))),
  ...(isTop ? [`${TOP_PREFIX}:${Math.trunc(order) || 0}`] : []),
];
