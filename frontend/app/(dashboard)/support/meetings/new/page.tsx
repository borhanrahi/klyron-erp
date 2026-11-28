"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost } from "@/lib/api";
import { Calendar, Save, ArrowLeft, Clock, Users, Video } from "lucide-react";

interface Employee { id: number; full_name: string | null; email: string | null; }
interface Page<T> { items: T[]; }
interface Created { data: { id: number } }

export default function NewMeetingPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [form, setForm] = useState({ title: "", description: "", zoom_link: "", start_time: "", end_time: "", attendees: [] as number[] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiGet<Page<Employee>>("/hr/employees?per_page=100")
      .then((res) => { if (active) setEmployees(res.items || []); })
      .catch(() => { if (active) setError("Could not load the employee list."); })
      .finally(() => { if (active) setLoadingEmployees(false); });
    return () => { active = false; };
  }, []);

  function toggleAttendee(id: number) {
    setForm((f) => ({ ...f, attendees: f.attendees.includes(id) ? f.attendees.filter((a) => a !== id) : [...f.attendees, id] }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { setError("A meeting title is required."); return; }
    setSaving(true); setError("");
    try {
      const res = await apiPost<Created>("/support/meetings", {
        title: form.title.trim(),
        description: form.description.trim() || null,
        zoom_link: form.zoom_link.trim() || null,
        start_time: form.start_time ? new Date(form.start_time).toISOString() : null,
        end_time: form.end_time ? new Date(form.end_time).toISOString() : null,
        attendees_json: form.attendees,
      });
      router.push(`/support/meetings/${res.data.id}`);
    } catch {
      setError("Could not schedule the meeting. Check the entered details and try again.");
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule Meeting"
        description="Create a meeting record in the system."
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Meetings", href: "/support/meetings" }, { label: "New Meeting" }]}
        icon={<Calendar className="h-6 w-6 text-primary" />}
        actions={<Link href="/support/meetings" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back to Meetings</Link>}
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>}

      <form onSubmit={(e) => void submit(e)} className="space-y-6">
        <div className="panel space-y-5 p-6">
          <h3 className="text-lg font-semibold">Meeting details</h3>
          <div className="grid gap-5 md:grid-cols-2">
            <label className="space-y-2 md:col-span-2"><span className="text-sm font-medium text-muted-foreground">Meeting title *</span><input className="field" placeholder="Enter meeting title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
            <label className="space-y-2 md:col-span-2"><span className="text-sm font-medium text-muted-foreground">Description / agenda</span><textarea rows={3} className="field resize-none" placeholder="Meeting agenda and talking points…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label className="space-y-2"><span className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Video className="h-4 w-4" /> Meeting link</span><input type="url" className="field" placeholder="https://…" value={form.zoom_link} onChange={(e) => setForm({ ...form, zoom_link: e.target.value })} /></label>
            <label className="space-y-2"><span className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Clock className="h-4 w-4" /> Starts at *</span><input type="datetime-local" className="field" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} required /></label>
            <label className="space-y-2"><span className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Clock className="h-4 w-4" /> Ends at</span><input type="datetime-local" className="field" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} /></label>
          </div>
        </div>

        <div className="panel p-6">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Users className="h-5 w-5 text-primary" /> Attendees</h3>
          {loadingEmployees ? <LoadingSkeleton variant="inline" /> : employees.length === 0 ? <p className="text-sm text-muted-foreground">No employees available to select.</p> : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {employees.map((e) => (
                <label key={e.id} className="flex cursor-pointer items-center gap-2 rounded-lg bg-muted p-3 transition-colors hover:bg-muted/80">
                  <input type="checkbox" className="h-4 w-4" checked={form.attendees.includes(e.id)} onChange={() => toggleAttendee(e.id)} />
                  <span className="truncate text-sm">{e.full_name || `Employee #${e.id}`}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link href="/support/meetings" className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={saving || !form.title.trim()}><Save className="h-4 w-4" /> {saving ? "Scheduling…" : "Schedule Meeting"}</button>
        </div>
      </form>
    </div>
  );
}
