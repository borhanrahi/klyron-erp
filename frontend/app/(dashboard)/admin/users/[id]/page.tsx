"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import {
  Users,
  ArrowLeft,
  Mail,
  Phone,
  Shield,
  Building2,
  Clock,
  Activity,
  Check,
  AlertCircle,
} from "lucide-react";

interface UserDetail {
  id: number;
  email: string;
  full_name: string;
  role_id: number | null;
  role_name: string | null;
  branch_id: number | null;
  branch_name: string | null;
  status: string;
  last_login: string | null;
  created_at: string;
  phone: string | null;
  designation: string | null;
  employee_id: number | null;
  employee_code: string | null;
  department_name: string | null;
}

interface ActivityItem {
  id: number;
  action: string;
  entity: string;
  entity_id: number | null;
  ip: string | null;
  timestamp: string;
}

interface RoleOption { id: number; name: string }
interface BranchOption { id: number; name: string }

function fmtDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [roleId, setRoleId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [status, setStatus] = useState("active");
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    apiGet<{ data: UserDetail }>(`/admin/users/${id}`)
      .then((res) => {
        const data = res.data;
        setUser(data);
        setFullName(data.full_name || "");
        setRoleId(data.role_id ? String(data.role_id) : "");
        setBranchId(data.branch_id ? String(data.branch_id) : "");
        setStatus(data.status || "active");
      })
      .catch(() => setError("Could not load this user. It may not exist or you may lack access."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    Promise.all([
      apiGet<{ items: RoleOption[] }>("/admin/roles", { per_page: "100" }),
      apiGet<{ items: BranchOption[] }>("/admin/branches", { per_page: "100" }),
    ])
      .then(([rolesRes, branchesRes]) => {
        setRoles(rolesRes.items || []);
        setBranches(branchesRes.items || []);
      })
      .catch(() => { setRoles([]); setBranches([]); });
  }, []);

  useEffect(() => {
    if (activeTab !== "activity") return;
    setActivityLoading(true);
    apiGet<{ items: ActivityItem[] }>(`/admin/users/${id}/activity`, { per_page: "100" })
      .then((res) => setActivity(res.items || []))
      .catch(() => setActivity([]))
      .finally(() => setActivityLoading(false));
  }, [activeTab, id]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await apiPut(`/admin/users/${id}`, {
        full_name: fullName.trim(),
        role_id: roleId ? Number(roleId) : null,
        branch_id: branchId ? Number(branchId) : null,
        status,
      });
      setEditing(false);
      load();
    } catch {
      setError("Could not save the user. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSkeleton variant="detail" rows={6} />;
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader title="User not found" breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Users", href: "/admin/users" }, { label: "Not found" }]} />
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertCircle className="h-4 w-4" /> {error}
          </div>
        )}
        <Link href="/admin/users" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back to users</Link>
      </div>
    );
  }

  const initials = (user.full_name || "?").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.full_name}
        description={[user.role_name, user.branch_name].filter(Boolean).join(" · ") || "No role or branch assigned"}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Users", href: "/admin/users" },
          { label: user.full_name },
        ]}
        icon={<Users className="h-6 w-6 text-primary" />}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/users" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</Link>
            {!editing && <button type="button" onClick={() => setEditing(true)} className="btn btn-primary">Edit user</button>}
          </div>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {editing ? (
        <form onSubmit={save} className="panel space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="full-name" className="mb-1.5 block text-sm font-medium text-muted-foreground">Full name *</label>
              <input id="full-name" className="field" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="role" className="mb-1.5 block text-sm font-medium text-muted-foreground">Role</label>
              <select id="role" className="field" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
                <option value="">No role</option>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="branch" className="mb-1.5 block text-sm font-medium text-muted-foreground">Branch</label>
              <select id="branch" className="field" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                <option value="">No branch</option>
                {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="status" className="mb-1.5 block text-sm font-medium text-muted-foreground">Status</label>
              <select id="status" className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving || !fullName.trim()} className="btn btn-primary">
              <Check className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary" disabled={saving}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="panel flex flex-col gap-4 p-6 md:flex-row md:items-center">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">{initials}</span>
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <span className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-muted-foreground" /> {user.email}</span>
            <span className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" /> {user.phone || "No phone"}</span>
            <span className="flex items-center gap-2 text-sm"><Shield className="h-4 w-4 text-muted-foreground" /> {user.role_name || "No role"}</span>
            <span className="flex items-center gap-2 text-sm"><Building2 className="h-4 w-4 text-muted-foreground" /> {user.branch_name || "No branch"}</span>
          </div>
          <StatusBadge status={user.status} variant={user.status === "active" ? "success" : user.status === "suspended" ? "danger" : "muted"} />
        </div>
      )}

      <div className="flex gap-1 border-b border-border">
        {[
          { id: "overview", label: "Overview" },
          { id: "activity", label: "Activity log" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`relative px-4 py-3 text-sm font-medium transition-colors ${activeTab === tab.id ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
          >
            {tab.label}
            {activeTab === tab.id && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="panel p-6">
            <h2 className="mb-4 text-base font-semibold">Personal details</h2>
            <dl className="space-y-3">
              {[
                ["Full name", user.full_name],
                ["Email", user.email],
                ["Phone", user.phone || "—"],
                ["Designation", user.designation || "—"],
                ["Department", user.department_name || "—"],
                ["Employee code", user.employee_code || "—"],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[130px_1fr] gap-3 border-b border-border pb-2 text-sm last:border-0">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-words font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="panel p-6">
            <h2 className="mb-4 text-base font-semibold">Account details</h2>
            <dl className="space-y-3">
              {[
                ["User ID", String(user.id)],
                ["Role", user.role_name || "—"],
                ["Branch", user.branch_name || "—"],
                ["Status", user.status],
                ["Joined", fmtDate(user.created_at)],
                ["Last login", fmtDate(user.last_login)],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[130px_1fr] gap-3 border-b border-border pb-2 text-sm last:border-0">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-words font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {activeTab === "activity" && (
        <div className="panel p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold"><Activity className="h-4 w-4 text-primary" /> Recorded activity</h2>
          {activityLoading ? (
            <LoadingSkeleton variant="detail" rows={4} />
          ) : activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No audit events recorded for this user.</p>
          ) : (
            <ol className="space-y-4">
              {activity.map((item) => (
                <li key={item.id} className="flex gap-3 border-b border-border pb-3 last:border-0">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{item.action} · {item.entity}{item.entity_id ? ` #${item.entity_id}` : ""}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" /> {fmtDate(item.timestamp)}{item.ip ? ` · ${item.ip}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
