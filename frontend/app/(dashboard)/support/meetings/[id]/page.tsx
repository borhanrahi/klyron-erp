"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { Calendar, ArrowLeft, Save, Clock, Users, Video, Copy, CheckCircle, FileText } from "lucide-react";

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
interface Response<T> { data: T }

const fmt = (v?: string | null) => v ? new Date(v).toLocaleString() : "—";
const localInput = (v?: string | null) => {
  if (!v) return "";
  const d = new Date(v);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const attendeesOf = (value: unknown): string[] => Array.isArray(value) ? value.map(String) : [];

export default function MeetingDetailPage() {
  const params = useParams<{ id: string }>();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", zoom_link: "", start_time: "", end_time: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiGet<Response<Meeting>>(`/support/meetings/${params.id}`)
      .then((res) => { if (active) setMeeting(res.data); })
      .catch(() => { if (active) setError("Could not load this meeting."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id]);

  function startEdit() {
    if (!meeting) return;
    setForm({ title: meeting.title, description: meeting.description || "", zoom_link: meeting.zoom_link || "", start_time: localInput(meeting.start_time), end_time: localInput(meeting.end_time) });
    setEditing(true);
  }

  async function save() {
    if (!meeting || !form.title.trim()) return;
    setSaving(true); setError("");
    try {
      const res = await apiPut<Response<Meeting>>(`/support/meetings/${meeting.id}`, {
        title: form.title.trim(),
        description: form.description.trim() || null,
        zoom_link: form.zoom_link.trim() || null,
        start_time: form.start_time ? new Date(form.start_time).toISOString() : null,
        end_time: form.end_time ? new Date(form.end_time).toISOString() : null,
      });
      setMeeting(res.data); setEditing(false);
    } catch { setError("Could not save the meeting."); }
    finally { setSaving(false); }
  }

  async function copyLink() {
    if (!meeting?.zoom_link) return;
    try { await navigator.clipboard.writeText(meeting.zoom_link); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setError("Could not copy the link."); }
  }

  if (loading) return <LoadingSkeleton variant="detail" rows={8} />;
  if (!meeting) return (
    <div className="space-y-6">
      <PageHeader title="Meeting" breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Meetings", href: "/support/meetings" }]} />
      <div className="panel p-6 text-sm text-danger">{error || "Meeting not found."}</div>
    </div>
  );

  const attendees = attendeesOf(meeting.attendees_json);
  const duration = meeting.start_time && meeting.end_time ? `${Math.round((new Date(meeting.end_time).getTime() - new Date(meeting.start_time).getTime()) / 60_000)} min` : "—";

  return (
    <div className="space-y-6">
      <PageHeader
        title={meeting.title}
        description={`Meeting #${meeting.id}`}
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Meetings", href: "/support/meetings" }, { label: `#${meeting.id}` }]}
        icon={<Calendar className="h-6 w-6 text-primary" />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/support/meetings" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</Link>
            <button type="button" className="btn btn-primary" onClick={startEdit}><Save className="h-4 w-4" /> Edit Meeting</button>
          </div>
        }
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>}

      {editing ? (
        <div className="panel space-y-5 p-6">
          <h3 className="text-lg font-semibold">Edit meeting</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Title *</span><input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Description</span><textarea rows={3} className="field resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Meeting link</span><input className="field" value={form.zoom_link} onChange={(e) => setForm({ ...form, zoom_link: e.target.value })} /></label>
            <label className="space-y-1 text-sm"><span className="text-muted-foreground">Starts at</span><input type="datetime-local" className="field" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></label>
            <label className="space-y-1 text-sm"><span className="text-muted-foreground">Ends at</span><input type="datetime-local" className="field" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} /></label>
          </div>
          <div className="flex gap-2"><button type="button" className="btn btn-primary" disabled={saving || !form.title.trim()} onClick={() => void save()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button><button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button></div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="panel p-6">
                <div className="mb-6 flex items-center gap-4"><span className="rounded-xl bg-primary/10 p-3 text-primary"><Video className="h-8 w-8" /></span><h3 className="text-xl font-bold">{meeting.title}</h3></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex items-center gap-3 rounded-xl bg-muted p-3"><Calendar className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Starts</p><p className="text-sm font-medium">{fmt(meeting.start_time)}</p></div></div>
                  <div className="flex items-center gap-3 rounded-xl bg-muted p-3"><Clock className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Ends / duration</p><p className="text-sm font-medium">{fmt(meeting.end_time)} · {duration}</p></div></div>
                </div>
                {meeting.zoom_link && (
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a href={meeting.zoom_link} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Join meeting <Video className="h-4 w-4" /></a>
                    <button type="button" className="btn btn-secondary" onClick={() => void copyLink()}>{copied ? <CheckCircle className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}{copied ? "Copied!" : "Copy link"}</button>
                  </div>
                )}
              </div>

              <div className="panel p-6">
                <h3 className="mb-4 text-lg font-semibold">Description</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{meeting.description || "No description recorded."}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="panel p-5">
                <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 text-primary" /> Attendees ({attendees.length})</h4>
                {attendees.length === 0 ? <p className="text-sm text-muted-foreground">No attendees recorded.</p> : (
                  <div className="space-y-3">{attendees.map((a, i) => <div key={`${a}-${i}`} className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{a.slice(0, 2).toUpperCase()}</span><span className="min-w-0 truncate text-sm">{a}</span></div>)}</div>
                )}
              </div>
              <div className="panel space-y-3 p-5">
                <h4 className="text-sm font-semibold">Meeting details</h4>
                <div className="flex justify-between border-b border-border/50 py-1.5 text-xs"><span className="text-muted-foreground">Organizer</span><span className="font-medium">{meeting.created_by ? `#${meeting.created_by}` : "—"}</span></div>
                <div className="flex justify-between border-b border-border/50 py-1.5 text-xs"><span className="text-muted-foreground">Created</span><span className="font-medium">{fmt(meeting.created_at)}</span></div>
                <div className="flex justify-between py-1.5 text-xs"><span className="text-muted-foreground">Duration</span><span className="font-medium">{duration}</span></div>
              </div>
              <div className="panel flex items-center gap-2 p-5 text-xs text-muted-foreground"><FileText className="h-4 w-4" /> Meeting # {meeting.id}</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
