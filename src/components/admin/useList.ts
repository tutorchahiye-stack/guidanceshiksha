"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdmin } from "./AdminProvider";
import { useApi, useDebounced, type Meta } from "./api";

type Sort = { key: string; dir: "asc" | "desc" };

/** Search + filters + sort + page state for a server-driven list; re-queries when any of them (or the site switcher) changes. */
export function useList<T>(path: string, initial: { sort: string; dir?: "asc" | "desc"; pageSize?: number; filters?: Record<string, string>; extra?: Record<string, string | undefined> }) {
  const { siteParam } = useAdmin();
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const [filters, setFilters] = useState<Record<string, string>>(initial.filters ?? {});
  const [sort, setSort] = useState<Sort>({ key: initial.sort, dir: initial.dir ?? "desc" });
  const [page, setPage] = useState(1);
  const pageSize = initial.pageSize ?? 25;
  const filterKey = JSON.stringify(filters) + JSON.stringify(initial.extra ?? {});

  useEffect(() => { setPage(1); }, [dq, filterKey, siteParam]);

  const query = useMemo(() => ({
    q: dq || undefined, ...filters, ...(initial.extra ?? {}), site: filters.site || siteParam, sort: sort.key, order: sort.dir, page, pageSize,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [dq, filterKey, siteParam, sort, page, pageSize]);

  const res = useApi<T[]>(path, query);
  const setFilter = useCallback((k: string, v: string) => setFilters((f) => ({ ...f, [k]: v })), []);
  const meta: Meta | undefined = res.meta;
  return {
    rows: res.data ?? [], meta, loading: res.loading, error: res.error, reload: res.reload, query,
    q, setQ, filters, setFilter, sort, setSort, page, setPage, pageSize,
    server: { page, pageSize, total: meta?.total ?? 0, onPage: setPage, sort, onSort: setSort, loading: res.loading },
  };
}
