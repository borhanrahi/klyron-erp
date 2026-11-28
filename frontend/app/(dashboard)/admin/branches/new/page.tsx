"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { apiGet, apiPost } from "@/lib/api";
import { Building2, ArrowLeft, AlertCircle } from "lucide-react";

interface UserOption {
  id: number;
  full_name: string;
}

export default function NewBranchPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [managerId, setManagerId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<{ items: UserOption[] }>("/admin/users", { per_page: "100" })
      .then((res) => setUsers(res.items || []))
      .catch(() => setUsers([]));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await apiPost("/admin/branches", {
        name: name.trim(),
        code: code.trim() || null,
        address: address.trim() || null,
        manager_id: managerId ? Number(managerId) : null,
        is_active: isActive,
      });
      router.push("/admin/branches");
      router.refresh();
    } catch {
      setError("Could not create the branch. Check the fields and try again.");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add New Branch"
        description="Set up a new office location or branch."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Branches", href: "/admin/branches" },
          { label: "New Branch" },
        ]}
        icon={<Building2 className="h-6 w-6 text-primary" />}
        actions={
          <Link href="/admin/branches" className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" /> Back to branches
          </Link>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      <form onSubmit={submit} className="panel max-w-3xl space-y-5 p-6">
        <div>
          <h2 className="text-base font-semibold">Branch information</h2>
          <p className="mt-1 text-xs text-muted-foreground">Fields marked * are required.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-muted-foreground">Branch name *</label>
            <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. West Coast Office" required />
          </div>
          <div>
            <label htmlFor="code" className="mb-1.5 block text-sm font-medium text-muted-foreground">Code</label>
            <input id="code" className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. WCO" />
          </div>
          <div>
            <label htmlFor="manager" className="mb-1.5 block text-sm font-medium text-muted-foreground">Manager</label>
            <select id="manager" className="field" value={managerId} onChange={(e) => setManagerId(e.target.value)}>
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.full_name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="address" className="mb-1.5 block text-sm font-medium text-muted-foreground">Address</label>
            <input id="address" className="field" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, city, country" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-primary" />
          Active branch
        </label>
        <div className="flex gap-2 border-t border-border pt-4">
          <button type="submit" disabled={saving || !name.trim()} className="btn btn-primary">
            {saving ? "Creating…" : "Create branch"}
          </button>
          <Link href="/admin/branches" className="btn btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
