"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import {
  Building2,
  Search,
  Plus,
  Eye,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

interface BranchItem {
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

const PER_PAGE = 25;

export default function BranchesPage() {
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    apiGet<{ items: BranchItem[]; total: number; page: number; pages: number }>(
      "/admin/branches",
      {
        page: String(page),
        per_page: String(PER_PAGE),
        ...(search ? { search } : {}),
      }
    )
      .then((res) => {
        setBranches(res.items || []);
        setTotal(res.total || 0);
        setPage(res.page || page);
        setPages(res.pages || 1);
      })
      .catch(() => setError("Could not load branches. Please try again."))
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branches"
        description="Manage your company locations and office branches."
        icon={<Building2 className="h-6 w-6 text-primary" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Branches" },
        ]}
        actions={
          <Link href="/admin/branches/new" className="btn btn-primary">
            <Plus className="h-4 w-4" /> Add Branch
          </Link>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search branches by name or code…"
              className="field pl-10"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" rows={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Branch</th>
                  <th className="hidden md:table-cell">Code</th>
                  <th className="hidden lg:table-cell">Address</th>
                  <th className="hidden lg:table-cell">Manager</th>
                  <th>Users</th>
                  <th>Status</th>
                  <th className="text-right">Open</th>
                </tr>
              </thead>
              <tbody>
                {branches.map((branch) => (
                  <tr key={branch.id}>
                    <td>
                      <span className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          <Building2 className="h-4 w-4 text-primary" />
                        </span>
                        <span>
                          <span className="block font-medium">{branch.name}</span>
                          <span className="num block text-[11px] text-muted-foreground">#{branch.id}</span>
                        </span>
                      </span>
                    </td>
                    <td className="hidden md:table-cell num text-muted-foreground">{branch.code || "—"}</td>
                    <td className="hidden lg:table-cell max-w-[220px] truncate text-muted-foreground">{branch.address || "—"}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{branch.manager_name || "Unassigned"}</td>
                    <td className="num">{branch.employee_count}</td>
                    <td>
                      <StatusBadge
                        status={branch.is_active ? "Active" : "Inactive"}
                        variant={branch.is_active ? "success" : "muted"}
                      />
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/admin/branches/${branch.id}`}
                        aria-label={`Open ${branch.name}`}
                        className="btn btn-ghost h-8 w-8 px-0"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
                {branches.length === 0 && (
                  <tr><td colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                    {search ? "No branches match this search." : "No branches have been added yet."}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {branches.length} of {total} branches</p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn btn-secondary h-8 w-8 px-0">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="num text-xs text-muted-foreground">{page} / {pages}</span>
            <button type="button" aria-label="Next page" disabled={page >= pages || loading} onClick={() => setPage((p) => Math.min(pages, p + 1))} className="btn btn-secondary h-8 w-8 px-0">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
