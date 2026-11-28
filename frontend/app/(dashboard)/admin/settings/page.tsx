"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { Settings, Save, Check, AlertCircle } from "lucide-react";

interface CompanySettings {
  id: number;
  name: string;
  currency: string | null;
  timezone: string | null;
  address: string | null;
  tax_id: string | null;
  subdomain: string | null;
  status: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("");
  const [timezone, setTimezone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    apiGet<{ data: CompanySettings }>("/admin/settings")
      .then((res) => {
        const data = res.data;
        setSettings(data);
        setName(data.name || "");
        setCurrency(data.currency || "");
        setTimezone(data.timezone || "");
        setAddress(data.address || "");
      })
      .catch(() => setError("Could not load company settings."))
      .finally(() => setLoading(false));
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await apiPut<{ data: CompanySettings }>("/admin/settings", {
        name: name.trim(),
        currency: currency.trim() || null,
        timezone: timezone.trim() || null,
        address: address.trim() || null,
      });
      setSettings(res.data);
      setSuccess(true);
    } catch {
      setError("Could not save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        description="Configure the settings stored for your company."
        icon={<Settings className="h-6 w-6 text-primary" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Settings" },
        ]}
        actions={
          <button type="submit" form="settings-form" className="btn btn-primary" disabled={loading || saving}>
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save settings"}
          </button>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          <Check className="h-4 w-4" /> Settings saved.
        </div>
      )}

      {loading ? (
        <LoadingSkeleton variant="detail" rows={6} />
      ) : (
        <form id="settings-form" onSubmit={save} className="panel max-w-3xl space-y-5 p-6">
          <div>
            <h2 className="text-base font-semibold">Company profile</h2>
            <p className="mt-1 text-xs text-muted-foreground">These values are read from and saved to your company record.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="company-name" className="mb-1.5 block text-sm font-medium text-muted-foreground">Company name *</label>
              <input id="company-name" className="field" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="currency" className="mb-1.5 block text-sm font-medium text-muted-foreground">Default currency</label>
              <input id="currency" className="field" value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="USD" />
            </div>
            <div>
              <label htmlFor="timezone" className="mb-1.5 block text-sm font-medium text-muted-foreground">Timezone</label>
              <input id="timezone" className="field" value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="UTC" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="address" className="mb-1.5 block text-sm font-medium text-muted-foreground">Address</label>
              <textarea id="address" rows={3} className="field" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          </div>

          {settings && (
            <dl className="space-y-3 border-t border-border pt-4">
              <h3 className="text-sm font-semibold">Record details</h3>
              {[
                ["Company ID", String(settings.id)],
                ["Subdomain", settings.subdomain || "—"],
                ["Tax ID", settings.tax_id || "—"],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[130px_1fr] gap-3 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[130px_1fr] items-center gap-3 text-sm">
                <dt className="text-muted-foreground">Status</dt>
                <dd><StatusBadge status={settings.status} variant={settings.status === "active" ? "success" : "muted"} /></dd>
              </div>
            </dl>
          )}
        </form>
      )}
    </div>
  );
}
