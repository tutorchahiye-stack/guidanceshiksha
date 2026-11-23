# Admin UI library (`@/components/admin/ui`)
Tokens live in `src/app/admin/admin.css` (`--a-s*` spacing, `--a-r*` radius, `--a-fs-*` type, `--a-ctl` 40px control height, semantic `--a-ok/warn/bad/info`; dark mode automatic).

- `PageHeader` - `<PageHeader title subtitle breadcrumb={[{label,href}]} actions={...} />`
- `Button` / `IconButton` - `<Button variant="primary|secondary|ghost|danger" size="sm|md|lg" loading icon="plus">`
- `Card` / `Section` - `<Card title description actions>...</Card>`
- `ActionCard` - big hub tile `<ActionCard icon title hint onClick|href />`
- `FormRow` - `<FormRow label help error required>{(id, aria) => <input id={id} {...aria}/>}</FormRow>`
- `Input` / `Select` / `Textarea` - pass `label help error required` for a full row, or omit label for bare
- `Switch` / `Checkbox` / `RadioGroup` - `<Switch checked onChange label help />`
- `SearchInput`, `FilterSelect`, `FilterBar` (+ `Chip`) - `<FilterBar chips onChip activeCount onClear>selects</FilterBar>`
- `Toolbar` - `<Toolbar left right />`
- `StatCard` - `<StatCard label value delta icon hint />`
- `Badge`, `StatusPill` - `<StatusPill status="published" />` (tone auto)
- `EmptyState` - `<EmptyState icon title hint action={<Button/>} />`
- `Skeleton` - `<Skeleton h={16} rows={3} />`
- `Alert` / `Callout` - `<Alert tone="info|ok|warn|bad" title>text</Alert>`
- `Tabs` - `<Tabs variant="underline|pill" tabs value onChange label />` (scrolls on mobile)
- `Stepper`, `Wizard` - `<Wizard steps step onStep onSave saving>step body</Wizard>`
- `Modal`, `Drawer`, `ConfirmDialog` - `<ConfirmDialog open title message danger onConfirm onCancel />`
- `useToast()` - `toast("Saved")`; error-like text turns red, or `toast(msg, "bad")`
- `DataTable` - sortable, sticky header, `rowActions`, `bulk`, `pageSizes`, cards under 768px
- `Pagination` - `<Pagination page pageSize total onPage onPageSize />`
- `ActionMenu` - row "..." menu `<ActionMenu items=[{label,onClick,danger}] />`
- `Tooltip`, `HelpHint` - `<HelpHint text="..." />` next to a label
- `KeyValueList` - `<KeyValueList items=[{label,value}] />`
- `ImageUpload` - wraps MediaPicker
- `useUnsavedWarning(dirty)` - browser prompt before leaving with unsaved edits

## Shell, nav and site scope
- Brand: "Guidance Shiksha Admin". Light theme only (no dark mode, stored theme is cleared).
- Sidebar = `src/components/admin/nav.ts` (`NAV` array, one line per screen: href, label, icon, feature/anyOf, group, mobile). Groups are an accordion, collapsed by default; the group of the current page opens itself.
- Top-bar site switcher (All sites / Guidance / JEE / CUET) is global. In any screen: `const { key, param, withSite } = useSiteScope()` from `components/admin/site/useWorkSite` (`useApi("x", { site: param })` or `withSite("x?page=1")`). Persisted in localStorage; `?site=jee` presets it.
- Dashboard (`/admin`): analytics first (KPIs, leads trend, by site/status/source/course/city, funnel, recent leads/payments), Quick Updates below. API `/api/admin/dashboard` is aggregated SQL, cached 15 s per admin and scope.
