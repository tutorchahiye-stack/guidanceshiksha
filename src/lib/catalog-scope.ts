import type { CatalogScope } from "@/sites/types";

/** Slug used to compare department names regardless of spelling ("Engineering & Technology" == "engineering-and-technology"). */
export const scopeSlug = (s: string): string => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Anything that can be narrowed by scope. Missing fields never exclude an item. */
export type Scopable = { dept?: string; department?: string; departments?: readonly string[]; level?: string; levels?: readonly string[] };

const depsOf = (i: Scopable): string[] => [i.dept, i.department, ...(i.departments ?? [])].filter((x): x is string => !!x);
const lvlsOf = (i: Scopable): string[] => [i.level, ...(i.levels ?? [])].filter((x): x is string => !!x);

/** Department allowed by the scope (also matches by prefix so "engineering" matches "Engineering & Technology"). */
export function deptInScope(dept: string, scope?: CatalogScope): boolean {
  if (!scope?.departments?.length) return true;
  const d = scopeSlug(dept);
  return scope.departments.some((x) => { const k = scopeSlug(x); return k === d || d.startsWith(k + "-") || k.startsWith(d + "-"); });
}
export function levelInScope(level: string, scope?: CatalogScope): boolean {
  if (!scope?.levels?.length) return true;
  return scope.levels.some((l) => l.toLowerCase() === level.toLowerCase());
}

/** Keep the items that belong to the site's catalogue scope. With no scope (or an empty one) the list is returned untouched. */
export function applyScope<T extends Scopable>(items: readonly T[], scope?: CatalogScope): T[] {
  if (!scope || (!scope.departments?.length && !scope.levels?.length)) return [...items];
  return items.filter((i) => {
    const d = depsOf(i);
    const l = lvlsOf(i);
    return (d.length === 0 || d.some((x) => deptInScope(x, scope))) && (l.length === 0 || l.some((x) => levelInScope(x, scope)));
  });
}
