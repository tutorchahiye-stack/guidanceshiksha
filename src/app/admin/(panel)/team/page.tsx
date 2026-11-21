"use client";
import { useState } from "react";
import { Guard, useAdmin } from "@/components/admin/AdminProvider";
import { SiteBadge } from "@/components/admin/badges";
import { api, errMsg, useApi } from "@/components/admin/api";
import { useList } from "@/components/admin/useList";
import { Badge, DataTable, Drawer, FilterSelect, FormField, Icon, Modal, PageHeader, SearchInput, Tabs, timeAgo, useToast, type Column } from "@/components/admin/ui";
import { ACTIONS, FEATURES, FEATURE_LABEL, ROLE_DESC, type Role, type SiteKey } from "@/lib/rbac";

export default function TeamPage() {
  return <Guard feature="users"><Team /></Guard>;
}

type Access = { siteKey: string; roleKey: string; roleLabel?: string };
type User = { id: string; name: string; email: string; status: "active" | "disabled"; isSuperAdmin: boolean; lastLoginAt: string | null; lockedUntil: string | null; access: Access[] };
type RoleRow = { key: string; label: string; description: string | null; isSystem: boolean; permissions: string[] };
type RolesRes = { roles: RoleRow[] };

function Team() {
  const { can } = useAdmin();
  const [tab, setTab] = useState<"users" | "matrix">("users");
  const roles = useApi<RolesRes>("team/roles");
  return (
    <>
      <PageHeader title="Team & Roles" subtitle="Who can do what, on which site" />
      <div className="mb-4"><Tabs label="Team sections" tabs={[{ key: "users", label: "Users" }, { key: "matrix", label: "Permission matrix" }]} value={tab} onChange={setTab} /></div>
      {tab === "users" ? <Users roles={roles.data?.roles ?? []} canCreate={can("users", "create")} canEdit={can("users", "edit")} canDelete={can("users", "delete")} /> : <Matrix roles={roles.data?.roles ?? []} reload={roles.reload} />}
    </>
  );
}

function Users({ roles, canCreate, canEdit, canDelete }: { roles: RoleRow[]; canCreate: boolean; canEdit: boolean; canDelete: boolean }) {
  const { me } = useAdmin();
  const L = useList<User>("team/users", { sort: "name", dir: "asc" });
  const [inv, setInv] = useState(false);
  const [edit, setEdit] = useState<User | null>(null);
  const roleOpts = roles.filter((r) => r.key !== "super_admin");

  const cols: Column<User>[] = [
    { key: "name", header: "User", primary: true, sortKey: "name", render: (u) => (<div><p className="font-semibold">{u.name}{u.isSuperAdmin && <span className="ml-1.5"><Badge tone="accent">Super Admin</Badge></span>}</p><p className="a-muted text-[12px]">{u.email}</p></div>) },
    { key: "access", header: "Access", render: (u) => (u.isSuperAdmin ? <span className="a-muted">All sites</span> : <span className="flex flex-wrap gap-1.5">{u.access.map((a) => <span key={a.siteKey} className="inline-flex items-center gap-1"><SiteBadge site={a.siteKey} /><span className="text-[12px]">{a.roleLabel ?? a.roleKey}</span></span>)}</span>) },
    { key: "status", header: "Status", sortKey: "status", render: (u) => (u.lockedUntil && new Date(u.lockedUntil) > new Date() ? <Badge tone="warn">Locked</Badge> : <Badge tone={u.status === "active" ? "ok" : "neutral"}>{u.status === "active" ? "Active" : "Disabled"}</Badge>) },
    { key: "last", header: "Last login", sortKey: "lastLoginAt", render: (u) => (u.lastLoginAt ? timeAgo(u.lastLoginAt) : "Never") },
  ];
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput value={L.q} onChange={L.setQ} placeholder="Search name or e-mail" />
        <FilterSelect label="Status" all="Any status" value={L.filters.status ?? ""} onChange={(v) => L.setFilter("status", v)} options={[{ value: "active", label: "Active" }, { value: "disabled", label: "Disabled" }]} />
        {canCreate && <button type="button" className="a-btn a-btn-primary ml-auto" onClick={() => setInv(true)}><Icon name="plus" size={16} />Invite user</button>}
      </div>
      {L.error && <p role="alert" className="mb-2" style={{ color: "var(--a-bad)" }}>{L.error}</p>}
      <DataTable caption="Users" rows={L.rows} columns={cols} getId={(u) => u.id} onRowClick={(u) => setEdit(u)} server={L.server} />
      <Invite open={inv} onClose={() => setInv(false)} roles={roleOpts} onDone={() => { setInv(false); L.reload(); }} />
      {edit && <EditUser user={edit} roles={roleOpts} canEdit={canEdit} canDelete={canDelete} isSelf={edit.id === me.user.id} onClose={() => setEdit(null)} onDone={() => { setEdit(null); L.reload(); }} />}
    </>
  );
}

/** One role per site selector (blank = no access). */
function SiteRoles({ value, onChange, roles, disabled }: { value: Record<string, string>; onChange: (v: Record<string, string>) => void; roles: RoleRow[]; disabled?: boolean }) {
  const { me, canAt } = useAdmin();
  return (
    <div className="flex flex-col gap-2">
      {me.sites.map((s) => (
        <div key={s.key} className="grid grid-cols-[1fr_1fr] items-center gap-2">
          <span className="flex items-center gap-2"><SiteBadge site={s.key} /><span>{s.name}</span></span>
          <select className="a-select" aria-label={`Role on ${s.name}`} disabled={disabled || !canAt(s.key as SiteKey, "users", "edit")} value={value[s.key] ?? ""} onChange={(e) => onChange({ ...value, [s.key]: e.target.value })}>
            <option value="">No access</option>
            {roles.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
        </div>
      ))}
      {value && Object.values(value).filter(Boolean).slice(0, 1).map((k) => <p key="d" className="a-muted text-[12px]">{ROLE_DESC[k as Role] ?? ""}</p>)}
    </div>
  );
}
const toGrants = (v: Record<string, string>) => Object.entries(v).filter(([, r]) => r).map(([siteKey, roleKey]) => ({ siteKey, roleKey }));

function Invite({ open, onClose, roles, onDone }: { open: boolean; onClose: () => void; roles: RoleRow[]; onDone: () => void }) {
  const { site, user } = useAdmin();
  const toast = useToast();
  const [f, setF] = useState({ email: "", name: "", sa: false });
  const [access, setAccess] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");
  const submit = async () => {
    setErr("");
    const grants = toGrants(access);
    try {
      const r = await api<{ inviteUrl?: string }>("team/users", { body: { email: f.email, name: f.name, access: grants.length || f.sa ? grants : site !== "all" ? [{ siteKey: site, roleKey: "viewer" }] : [], isSuperAdmin: f.sa || undefined } });
      toast("Invitation sent");
      if (r.data.inviteUrl) { setLink(r.data.inviteUrl); return; }
      setF({ email: "", name: "", sa: false }); setAccess({}); onDone();
    } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <Modal open={open} onClose={() => { setLink(""); onClose(); }} title="Invite user" subtitle="They get an e-mail with a link to set their password"
      footer={link ? <button type="button" className="a-btn a-btn-primary" onClick={() => { setLink(""); setF({ email: "", name: "", sa: false }); setAccess({}); onDone(); }}>Done</button> : <><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button type="button" className="a-btn a-btn-primary" onClick={() => void submit()}>Send invite</button></>}>
      {link ? (
        <div className="flex flex-col gap-2"><p>Invitation created.</p><p className="a-muted break-all text-[12px]">Dev only (no e-mail provider configured): <a className="underline" href={link}>{link}</a></p></div>
      ) : (
        <div className="flex flex-col gap-3.5">
          <FormField label="Full name">{(id) => <input id={id} className="a-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</FormField>
          <FormField label="E-mail">{(id) => <input id={id} className="a-input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</FormField>
          <div><div className="a-label mb-1">Role per site</div><SiteRoles value={access} onChange={setAccess} roles={roles} /></div>
          {user.isSuperAdmin && <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" checked={f.sa} onChange={(e) => setF({ ...f, sa: e.target.checked })} />Super Admin (all sites, all permissions)</label>}
          {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
        </div>
      )}
    </Modal>
  );
}

function EditUser({ user, roles, canEdit, canDelete, isSelf, onClose, onDone }: { user: User; roles: RoleRow[]; canEdit: boolean; canDelete: boolean; isSelf: boolean; onClose: () => void; onDone: () => void }) {
  const { user: me } = useAdmin();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [status, setStatus] = useState(user.status);
  const [sa, setSa] = useState(user.isSuperAdmin);
  const [access, setAccess] = useState<Record<string, string>>(Object.fromEntries(user.access.map((a) => [a.siteKey, a.roleKey])));
  const [err, setErr] = useState("");
  const locked = user.isSuperAdmin && !me.isSuperAdmin;
  const off = !canEdit || locked;

  const save = async () => {
    setErr("");
    try {
      await api(`team/users/${user.id}`, { method: "PATCH", body: { name, status, ...(me.isSuperAdmin && !isSelf ? { isSuperAdmin: sa } : {}), access: toGrants(access) } });
      toast("User updated"); onDone();
    } catch (e) { setErr(errMsg(e)); }
  };
  const reset = async () => {
    try { const r = await api<{ devResetUrl?: string }>(`team/users/${user.id}/reset-password`, { body: {} }); toast(r.data.devResetUrl ? `Reset link (dev): ${r.data.devResetUrl}` : "Password reset link sent"); } catch (e) { toast(errMsg(e)); }
  };
  const del = async () => {
    if (!window.confirm(`Delete ${user.name}? They are signed out and cannot log in.`)) return;
    try { await api(`team/users/${user.id}`, { method: "DELETE" }); toast("User deleted"); onDone(); } catch (e) { toast(errMsg(e)); }
  };
  return (
    <Drawer open onClose={onClose} title={user.name} subtitle={user.email}
      footer={<>
        {canDelete && !isSelf && !locked && <button type="button" className="a-btn a-btn-danger mr-auto" onClick={() => void del()}>Delete</button>}
        <button type="button" className="a-btn" onClick={onClose}>Close</button>
        {!off && <button type="button" className="a-btn a-btn-primary" onClick={() => void save()}>Save changes</button>}
      </>}>
      <div className="flex flex-col gap-4">
        <FormField label="Name">{(id) => <input id={id} className="a-input" disabled={off} value={name} onChange={(e) => setName(e.target.value)} />}</FormField>
        <FormField label="Status" hint={isSelf ? "You cannot disable your own account." : undefined}>{(id) => <select id={id} className="a-select" disabled={off || isSelf} value={status} onChange={(e) => setStatus(e.target.value as "active" | "disabled")}><option value="active">Active</option><option value="disabled">Disabled</option></select>}</FormField>
        {me.isSuperAdmin && !isSelf && <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="a-check" checked={sa} onChange={(e) => setSa(e.target.checked)} />Super Admin (all sites, all permissions)</label>}
        <div><div className="a-label mb-1">Role per site</div><SiteRoles value={access} onChange={setAccess} roles={roles} disabled={off} /></div>
        <div className="a-muted text-[12.5px]">Last login: {user.lastLoginAt ? timeAgo(user.lastLoginAt) : "never"}. Changing roles or disabling signs the user out everywhere.</div>
        {canEdit && !isSelf && !locked && <button type="button" className="a-btn self-start" onClick={() => void reset()}>Send password reset link</button>}
        {err && <p role="alert" style={{ color: "var(--a-bad)" }}>{err}</p>}
      </div>
    </Drawer>
  );
}

function Matrix({ roles, reload }: { roles: RoleRow[]; reload: () => Promise<void> }) {
  const { user } = useAdmin();
  const toast = useToast();
  const [role, setRole] = useState("counsellor");
  const [draft, setDraft] = useState<Record<string, Set<string>>>({});
  const cur = roles.find((r) => r.key === role);
  const perms = draft[role] ?? new Set(cur?.permissions ?? []);
  const fixed = role === "super_admin" || !user.isSuperAdmin;
  const dirty = !!draft[role];

  const toggle = (p: string) => {
    if (fixed) return;
    const n = new Set(perms);
    if (n.has(p)) n.delete(p); else n.add(p);
    setDraft({ ...draft, [role]: n });
  };
  const save = async () => {
    try { await api(`team/roles/${role}`, { method: "PUT", body: { permissions: Array.from(perms) } }); toast("Permissions saved. They apply immediately."); const d = { ...draft }; delete d[role]; setDraft(d); await reload(); } catch (e) { toast(errMsg(e)); }
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="role-pick" className="a-label">Role</label>
        <select id="role-pick" className="a-select" style={{ width: "auto" }} value={role} onChange={(e) => setRole(e.target.value)}>{roles.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select>
        <span className="a-muted">{ROLE_DESC[role as Role] ?? cur?.description}</span>
        {!fixed && <button type="button" className="a-btn a-btn-primary ml-auto" disabled={!dirty} onClick={() => void save()}>Save permissions</button>}
      </div>
      <div className="a-card overflow-x-auto">
        <table className="a-table">
          <caption className="a-sr">Permission matrix for {cur?.label}</caption>
          <thead><tr><th>Feature</th>{ACTIONS.map((a) => <th key={a} style={{ textAlign: "center" }}>{a}</th>)}</tr></thead>
          <tbody>
            {FEATURES.map((f) => (
              <tr key={f}>
                <td className="font-medium">{FEATURE_LABEL[f]}</td>
                {ACTIONS.map((a) => (
                  <td key={a} style={{ textAlign: "center" }}>
                    <input type="checkbox" className="a-check" aria-label={`${cur?.label}: ${f} ${a}`} checked={role === "super_admin" || perms.has(`${f}:${a}`)} disabled={fixed} onChange={() => toggle(`${f}:${a}`)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="a-muted text-[12.5px]">{role === "super_admin" ? "Super Admin always has every permission." : user.isSuperAdmin ? "Changes are stored in the database and apply on the user's next request." : "Only a Super Admin can edit the matrix."}</p>
    </div>
  );
}
