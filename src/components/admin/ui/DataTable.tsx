"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { EmptyState } from "./primitives";
import { ActionMenu } from "./Layout";
import { Pagination } from "./Flow";

export type Column<T> = {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  /** Provide to make the column sortable (client mode). */
  sort?: (row: T) => string | number;
  /** Server field name: makes the column sortable in server mode. */
  sortKey?: string;
  /** Title line of the mobile card (default: first column). */
  primary?: boolean;
  hideOnCard?: boolean;
  align?: "right";
};

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  getId: (row: T) => string;
  pageSize?: number;
  selectable?: boolean;
  selected?: Set<string>;
  onSelectedChange?: (s: Set<string>) => void;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  initialSort?: { key: string; dir: "asc" | "desc" };
  caption: string;
  /** Per-row "..." menu (also shown on mobile cards). */
  rowActions?: (row: T) => { label: string; onClick: () => void; danger?: boolean; hidden?: boolean }[];
  /** Buttons shown in a bar when rows are selected (needs selectable). */
  bulk?: ReactNode;
  /** Show a rows-per-page picker (client mode). */
  pageSizes?: number[];
  /** Server-driven table: rows are already one page; sorting/paging are delegated to the parent. */
  server?: { page: number; pageSize: number; total: number; onPage: (p: number) => void; sort?: { key: string; dir: "asc" | "desc" }; onSort: (s: { key: string; dir: "asc" | "desc" }) => void; loading?: boolean };
};

export function DataTable<T>({ rows, columns, getId, pageSize: pageSize0 = 10, selectable, selected, onSelectedChange, onRowClick, empty, initialSort, caption, server, rowActions, bulk, pageSizes }: Props<T>) {
  const [ps, setPs] = useState(pageSize0);
  const pageSize = ps;
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (server) return rows;
    const col = columns.find((c) => c.key === sort?.key);
    if (!col?.sort || !sort) return rows;
    const f = col.sort;
    const m = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = f(a), y = f(b);
      return (x < y ? -1 : x > y ? 1 : 0) * m;
    });
  }, [rows, columns, sort, server]);

  const total = server ? server.total : sorted.length;
  const size = server ? server.pageSize : pageSize;
  const curPage = server ? server.page - 1 : page;
  const pages = Math.max(1, Math.ceil(total / size));
  useEffect(() => { if (!server && page > pages - 1) setPage(0); }, [pages, page, server]);
  const view = server ? rows : sorted.slice(page * pageSize, page * pageSize + pageSize);
  const goto = (p: number) => (server ? server.onPage(p + 1) : setPage(p));
  const activeSort = server ? server.sort : sort;
  const sortBy = (c: Column<T>) => {
    const k = server ? c.sortKey! : c.key;
    const next = { key: k, dir: (activeSort?.key === k && activeSort.dir === "asc" ? "desc" : "asc") as "asc" | "desc" };
    if (server) server.onSort(next); else setSort(next);
  };
  const sortable = (c: Column<T>) => (server ? !!c.sortKey : !!c.sort);

  const sel = selected ?? new Set<string>();
  const toggle = (id: string) => { const n = new Set(sel); if (n.has(id)) n.delete(id); else n.add(id); onSelectedChange?.(n); };
  const allOn = view.length > 0 && view.every((r) => sel.has(getId(r)));
  const toggleAll = () => { const n = new Set(sel); view.forEach((r) => (allOn ? n.delete(getId(r)) : n.add(getId(r)))); onSelectedChange?.(n); };

  const title = columns.find((c) => c.primary) ?? columns[0];
  const activate = (r: T) => onRowClick?.(r);
  const keyAct = (e: React.KeyboardEvent, r: T) => { if (onRowClick && (e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); activate(r); } };

  return (
    <>
    {selectable && bulk && sel.size > 0 && (
      <div className="a-bulk" role="region" aria-label="Bulk actions"><span>{sel.size} selected</span>{bulk}<button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => onSelectedChange?.(new Set())}>Clear</button></div>
    )}
    <div className="a-card overflow-hidden">
      {view.length === 0 ? (
        empty ?? <EmptyState title="Nothing to show" hint="Try changing the filters or search." />
      ) : (
        <>
          {/* desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="a-table">
              <caption className="a-sr">{caption}</caption>
              <thead>
                <tr>
                  {selectable && (
                    <th style={{ width: 36 }}><input type="checkbox" className="a-check" checked={allOn} onChange={toggleAll} aria-label="Select all rows on this page" /></th>
                  )}
                  {columns.map((c) => (
                    <th key={c.key} style={{ textAlign: c.align }} aria-sort={activeSort?.key === (server ? c.sortKey : c.key) ? (activeSort?.dir === "asc" ? "ascending" : "descending") : undefined}>
                      {sortable(c) ? (
                        <button type="button" onClick={() => sortBy(c)}>
                          {c.header}
                          {activeSort?.key === (server ? c.sortKey : c.key) && <Icon name={activeSort?.dir === "asc" ? "up" : "down"} size={14} />}
                        </button>
                      ) : c.header}
                    </th>
                  ))}
                  {rowActions && <th style={{ width: 48 }}><span className="a-sr">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {view.map((r) => {
                  const id = getId(r);
                  return (
                    <tr key={id} data-clickable={!!onRowClick} tabIndex={onRowClick ? 0 : undefined} onClick={() => activate(r)} onKeyDown={(e) => keyAct(e, r)}>
                      {selectable && (
                        <td onClick={(e) => e.stopPropagation()}><input type="checkbox" className="a-check" checked={sel.has(id)} onChange={() => toggle(id)} aria-label={`Select ${id}`} /></td>
                      )}
                      {columns.map((c) => (
                        <td key={c.key} style={{ textAlign: c.align }}>{c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? "")}</td>
                      ))}
                      {rowActions && <td style={{ textAlign: "right" }}><ActionMenu items={rowActions(r)} /></td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* mobile cards */}
          <div className="md:hidden" role="list" aria-label={caption}>
            {view.map((r) => {
              const id = getId(r);
              return (
                <div key={id} role="listitem" className="a-rowcard" data-clickable={!!onRowClick} tabIndex={onRowClick ? 0 : undefined} onClick={() => activate(r)} onKeyDown={(e) => keyAct(e, r)}>
                  <div className="flex items-start gap-2">
                    {selectable && (
                      <input type="checkbox" className="a-check mt-1" checked={sel.has(id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(id)} aria-label={`Select ${id}`} />
                    )}
                    <div className="min-w-0 flex-1 font-semibold">{title.render ? title.render(r) : String((r as Record<string, unknown>)[title.key] ?? "")}</div>
                    {rowActions && <ActionMenu items={rowActions(r)} />}
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                    {columns.filter((c) => c !== title && !c.hideOnCard).map((c) => (
                      <div key={c.key} className="min-w-0">
                        <dt className="a-label">{c.header}</dt>
                        <dd className="m-0 break-words">{c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? "")}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </div>
          <Pagination page={curPage + 1} pageSize={size} total={total} loading={server?.loading} onPage={(p) => goto(p - 1)} onPageSize={!server && pageSizes ? (n) => { setPs(n); setPage(0); } : undefined} sizes={pageSizes} />
        </>
      )}
    </div>
    </>
  );
}
