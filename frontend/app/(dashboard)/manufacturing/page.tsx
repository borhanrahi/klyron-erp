import Link from "next/link";
import { ArrowUpRight, Factory, LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";

export default function ManufacturingOverviewPage() {
  return (
    <div className="space-y-6 animate-in fade-in-0 duration-200">
      <PageHeader
        title="Manufacturing"
        description="Bill of materials and production details."
        icon={<Factory className="h-6 w-6 text-primary" />}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary">
            <Factory className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold">Bill of Materials</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Open a BOM record to view its details and components.
            </p>
          </div>
        </div>

        <Link
          href="/dashboard"
          className="group flex items-start gap-3 rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/50 hover:shadow-md active:scale-[0.98]"
        >
          <div className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold group-hover:text-primary transition-colors">
                Dashboard
              </h2>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Return to the main dashboard.</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
