"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import {
  Building2,
  ArrowLeft,
  MapPin,
  User,
  Users,
  Check,
  AlertCircle,
} from "lucide-react";

interface BranchDetail {
  id: number;
  name: string;
  code: string | null;
  address: string | null;
  manager_id: number | null;
  manager_name: string | null;
  employee_count: number;
  is_active: boolean;
  created_at: string;
}

interface BranchUser {
  id: number;
  full_name: string;
  email: string;
  role_name: string | null;
  designation: string | null;
  status: string;
}

interface UserOption {
  id: number;
  full_name: string;
}

function fmtDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export default function BranchDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [branch, setBranch] = useState<BranchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [managerId, setManagerId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userOptions, setUserOptions] = useState<UserOption[]>([]);
  const [branchUsers, setBranchUsers] = useState<BranchUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    apiGet<{ data: BranchDetail }>(`/admin/branches/${id}`)
      .then((res) => {
        const data = res.data;
        setBranch(data);
        setName(data.name || "");
        setCode(data.code || "");
        setAddress(data.address || "");
        setManagerId(data.manager_id ? String(data.manager_id) : "");
        setIsActive(Boolean(data.is_active));
      })
      .catch(() => setError("Could not load this branch. It may not exist or you may lack access."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!editing) return;
    apiGet<{ items: UserOption[] }>("/admin/users", { per_page: "100" })
      .then((res) => setUserOptions(res.items || []))
      .catch(() => setUserOptions([]));
  }, [editing]);

  useEffect(() => {
    if (activeTab !== "employees") return;
    setUsersLoading(true);
    apiGet<{ items: BranchUser[] }>(`/admin/branches/${id}/users`, { per_page: "100" })
      .then((res) => setBranchUsers(res.items || []))
      .catch(() => setBranchUsers([]))
      .finally(() => setUsersLoading(false));
  }, [activeTab, id]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await apiPut(`/admin/branches/${id}`, {
        name: name.trim(),
        code: code.trim() || null,
        address: address.trim() || null,
        manager_id: managerId ? Number(managerId) : null,
        is_active: isActive,
      });
      setEditing(false);
      load();
    } catch {
      setError("Could not save the branch. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSkeleton variant="detail" rows={6} />;
  }

  if (!branch) {
    return (
      <div className="space-y-6">
        <PageHeader title="Branch not found" breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Branches", href: "/admin/branches" }, { label: "Not found" }]} />
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertCircle className="h-4 w-4" /> {error}
          </div>
        )}
        <Link href="/admin/branches" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back to branches</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={branch.name}
        description={[branch.code, branch.address].filter(Boolean).join(" · ") || "No address on file"}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Branches", href: "/admin/branches" },
          { label: branch.name },
        ]}
        icon={<Building2 className="h-6 w-6 text-primary" />}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/branches" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</Link>
            {!editing && (
              <button type="button" onClick={() => setEditing(true)} className="btn btn-primary">Edit branch</button>
            )}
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
              <label htmlFor="branch-name" className="mb-1.5 block text-sm font-medium text-muted-foreground">Branch name *</label>
              <input id="branch-name" className="field" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="branch-code" className="mb-1.5 block text-sm font-medium text-muted-foreground">Code</label>
              <input id="branch-code" className="field" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div>
              <label htmlFor="branch-manager" className="mb-1.5 block text-sm font-medium text-muted-foreground">Manager</label>
              <select id="branch-manager" className="field" value={managerId} onChange={(e) => setManagerId(e.target.value)}>
                <option value="">Unassigned</option>
                {userOptions.map((user) => (
                  <option key={user.id} value={user.id}>{user.full_name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="branch-address" className="mb-1.5 block text-sm font-medium text-muted-foreground">Address</label>
              <input id="branch-address" className="field" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-primary" />
            Active branch
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={saving || !name.trim()} className="btn btn-primary">
              <Check className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary" disabled={saving}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="panel flex flex-col gap-4 p-6 md:flex-row md:items-center">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Building2 className="h-7 w-7 text-primary" />
          </span>
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <span className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 text-muted-foreground" /> {branch.address || "No address"}</span>
            <span className="flex items-center gap-2 text-sm"><User className="h-4 w-4 text-muted-foreground" /> {branch.manager_name || "Unassigned"}</span>
            <span className="flex items-center gap-2 text-sm"><Users className="h-4 w-4 text-muted-foreground" /> {branch.employee_count} users</span>
            <StatusBadge status={branch.is_active ? "Active" : "Inactive"} variant={branch.is_active ? "success" : "muted"} />
          </div>
        </div>
      )}

      <div className="flex gap-1 border-b border-border">
        {[
          { id: "overview", label: "Overview" },
          { id: "employees", label: "Users" },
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
        <div className="panel p-6">
          <h2 className="mb-4 text-base font-semibold">Branch details</h2>
          <dl className="space-y-3">
            {[
              ["Branch ID", String(branch.id)],
              ["Code", branch.code || "—"],
              ["Name", branch.name],
              ["Manager", branch.manager_name || "Unassigned"],
              ["Users assigned", String(branch.employee_count)],
              ["Created", fmtDate(branch.created_at)],
              ["Status", branch.is_active ? "Active" : "Inactive"],
              ["Address", branch.address || "—"],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[140px_1fr] gap-3 border-b border-border pb-2 text-sm last:border-0">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-words font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {activeTab === "employees" && (
        <div className="panel overflow-hidden">
          {usersLoading ? (
            <LoadingSkeleton variant="table" rows={4} />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th className="hidden md:table-cell">Role</th>
                  <th className="hidden lg:table-cell">Designation</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {branchUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <span className="block font-medium">{user.full_name}</span>
                      <span className="block text-xs text-muted-foreground">{user.email}</span>
                    </td>
                    <td className="hidden md:table-cell text-muted-foreground">{user.role_name || "—"}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{user.designation || "—"}</td>
                    <td><StatusBadge status={user.status} variant={user.status === "active" ? "success" : "muted"} /></td>
                  </tr>
                ))}
                {branchUsers.length === 0 && (
                  <tr><td colSpan={4} className="py-10 text-center text-sm text-muted-foreground">No users are assigned to this branch.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
