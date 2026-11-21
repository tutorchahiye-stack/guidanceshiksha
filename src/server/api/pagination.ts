import { and, asc, desc, ilike, or, sql, type AnyColumn, type SQL } from "drizzle-orm";
import { z } from "zod";

/** Standard list query: ?page=1&pageSize=25&q=text&sort=createdAt&order=desc (extend with .extend({...})). */
export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(100).optional(),
  sort: z.string().trim().max(40).optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});
export type ListQuery = z.output<typeof listQuery>;

export type PageMeta = { page: number; pageSize: number; total: number; totalPages: number };

export const pageWindow = ({ page, pageSize }: Pick<ListQuery, "page" | "pageSize">) => ({ limit: pageSize, offset: (page - 1) * pageSize });
export const pageMeta = (q: Pick<ListQuery, "page" | "pageSize">, total: number): PageMeta => ({
  page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
});

/** Case-insensitive search across columns; escapes % and _ in user input. Returns undefined when q is empty. */
export function searchAny(columns: AnyColumn[], q?: string): SQL | undefined {
  if (!q) return undefined;
  const pat = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  return or(...columns.map((c) => ilike(c, pat)));
}

/** Safe ORDER BY from a user-supplied key against an allow-list of columns. */
export function orderBy(allowed: Record<string, AnyColumn>, sort: string | undefined, order: "asc" | "desc", fallback: AnyColumn) {
  const col = (sort && allowed[sort]) || fallback;
  return order === "asc" ? asc(col) : desc(col);
}

/** Combine optional filter conditions (undefined entries ignored). */
export const where = (...conds: (SQL | undefined)[]): SQL | undefined => and(...conds);

/** `select count(*)` expression helper. */
export const countAll = sql<number>`count(*)::int`;
