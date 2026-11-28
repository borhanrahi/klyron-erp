"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { BookOpen, Search, FileText, LifeBuoy } from "lucide-react";

interface Article { id: number; title: string; category: string | null; updated_at: string | null; }
interface Page<T> { items: T[]; total: number; }

export default function KnowledgeBasePage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { per_page: "25" };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Article>>("/support/knowledge", params);
      setArticles(res.items || []); setTotal(res.total || 0);
    } catch { setArticles([]); setError("Could not load knowledge base articles."); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Knowledge Base"
        description="Published help articles."
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Knowledge Base" }]}
        icon={<BookOpen className="h-6 w-6 text-primary" />}
      />

      <div className="panel p-8 text-center">
        <h2 className="text-2xl font-bold tracking-tight">How can we help?</h2>
        <p className="mt-2 text-sm text-muted-foreground">Search published articles below.</p>
        <div className="relative mx-auto mt-6 max-w-xl"><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" /><input className="field h-12 pl-12" placeholder="Search articles…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      <div className="panel overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border p-4"><FileText className="h-5 w-5 text-primary" /><h3 className="text-sm font-semibold">Articles</h3></div>
        {loading ? <LoadingSkeleton variant="table" rows={5} /> : articles.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">No knowledge base articles are available.</p>
            <p className="mt-1 text-xs text-muted-foreground">{search ? "No article matches this search." : "Articles will appear here once published."}</p>
            <Link href="/support/tickets" className="btn btn-secondary mt-4"><LifeBuoy className="h-4 w-4" /> Visit support tickets</Link>
          </div>
        ) : (
          <div className="divide-y divide-border">{articles.map((a) => <div key={a.id} className="p-4"><p className="text-sm font-medium">{a.title}</p><p className="text-xs text-muted-foreground">{[a.category, a.updated_at].filter(Boolean).join(" · ") || "—"}</p></div>)}</div>
        )}
        {!loading && <div className="border-t border-border p-4 text-xs text-muted-foreground">{total} article(s) available</div>}
      </div>
    </div>
  );
}
