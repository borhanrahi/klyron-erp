"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { Calendar, Search, Plus, Video, Clock, Users, ChevronLeft, ChevronRight } from "lucide-react";

interface Meeting {
  id: number;
  title: string;
  description: string | null;
  zoom_link: string | null;
  start_time: string | null;
  end_time: string | null;
  attendees_json: unknown;
  created_by: number | null;
  created_at: string;
}
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const fmtDate = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const fmtTime = (v?: string | null) => v ? new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
const attendeesOf = (m: Meeting): string[] => Array.isArray(m.attendees_json) ? m.attendees_json.map(String) : [];

export default function MeetingsPage() {
  const [items, setItems] = useState<Meeting[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "calendar">("list");
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: "25" };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Meeting>>("/support/meetings", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load meetings."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  const now = new Date();
  const upcoming = items.filter((m) => m.start_time && new Date(m.start_time) >= now);
  const past = items.filter((m) => m.end_time && new Date(m.end_time) < now);
  const weekEnd = new Date(now.getTime() + 7 * 86_400_000);
  const thisWeek = items.filter((m) => m.start_time && new Date(m.start_time) >= now && new Date(m.start_time) <= weekEnd);
  const booked = items.reduce((sum, m) => {
    if (!m.start_time || !m.end_time) return sum;
    return sum + Math.max(0, (new Date(m.end_time).getTime() - new Date(m.start_time).getTime()) / 3_600_000);
  }, 0);

  const calendarCells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
    const count = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1))];
  }, [cursor]);
  const meetingsOn = (d: Date) => items.filter((m) => m.start_time && new Date(m.start_time).toDateString() === d.toDateString());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meetings"
        description="Scheduled meetings recorded in the system."
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Meetings" }]}
        icon={<Calendar className="h-6 w-6 text-primary" />}
        actions={<Link href="/support/meetings/new" className="btn btn-primary"><Plus className="h-4 w-4" /> Schedule Meeting</Link>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total meetings</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : total}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Upcoming (loaded)</p><p className="num mt-2 text-2xl font-bold text-info">{upcoming.length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Next 7 days (loaded)</p><p className="num mt-2 text-2xl font-bold">{thisWeek.length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Booked hours (loaded)</p><p className="num mt-2 text-2xl font-bold">{booked.toFixed(1)}h</p><p className="mt-1 text-xs text-muted-foreground">{past.length} in the past</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      <div className="panel p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search meetings…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
          <div className="flex gap-1 rounded-lg bg-muted p-0.5">
            {(["list", "calendar"] as const).map((mode) => <button key={mode} type="button" onClick={() => setView(mode)} className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${view === mode ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{mode}</button>)}
          </div>
        </div>
      </div>

      {loading ? <LoadingSkeleton variant="table" rows={5} /> : view === "list" ? (
        <div className="space-y-3">
          {items.map((m) => {
            const attendees = attendeesOf(m);
            return (
              <div key={m.id} className="panel flex items-start gap-4 p-5">
                <span className="shrink-0 rounded-xl bg-primary/10 p-3 text-primary"><Calendar className="h-6 w-6" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h4 className="text-sm font-semibold">{m.title}</h4>{m.zoom_link && <Video className="h-4 w-4 text-success" />}</div>
                  {m.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{m.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{fmtDate(m.start_time)} · {fmtTime(m.start_time)}{m.end_time ? ` – ${fmtTime(m.end_time)}` : ""}</span>
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" />{attendees.length} attendee(s)</span>
                    {m.created_by && <span>Organizer #{m.created_by}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {m.zoom_link && <a href={m.zoom_link} target="_blank" rel="noopener noreferrer" className="btn btn-secondary h-8 w-8 px-0" aria-label="Open meeting link"><Video className="h-4 w-4" /></a>}
                  <Link href={`/support/meetings/${m.id}`} className="btn btn-ghost h-8 w-8 px-0" aria-label={`Open ${m.title}`}>→</Link>
                </div>
              </div>
            );
          })}
          {items.length === 0 && <div className="panel p-12 text-center text-sm text-muted-foreground">No meetings found.</div>}
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-border p-4">
            <div className="flex items-center gap-2"><button type="button" className="btn btn-secondary h-8 w-8 px-0" aria-label="Previous month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></button><h3 className="text-sm font-semibold">{cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3><button type="button" className="btn btn-secondary h-8 w-8 px-0" aria-label="Next month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></button></div>
          </div>
          <div className="p-4"><div className="mb-2 grid grid-cols-7 gap-2">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>)}</div>
            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((d, i) => d ? (
                <div key={i} className="min-h-[80px] rounded-xl border border-border p-2"><span className="text-sm font-medium">{d.getDate()}</span><div className="mt-1 space-y-1">{meetingsOn(d).map((m) => <Link key={m.id} href={`/support/meetings/${m.id}`} className="block truncate rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary" title={m.title}>{m.title}</Link>)}</div></div>
              ) : <div key={i} className="min-h-[80px] rounded-xl border border-border bg-muted/20" />)}
            </div>
          </div>
        </div>
      )}

      {view === "list" && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} meetings</p>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
            <span className="num text-xs text-muted-foreground">{page} / {pages}</span>
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
