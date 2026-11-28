"use client";

import { PageHeader } from "@/components/common/PageHeader";
import Link from "next/link";
import { Puzzle, ArrowRight } from "lucide-react";

export default function IntegrationsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        description="Third-party services connected to this workspace."
        icon={<Puzzle className="h-6 w-6 text-primary" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Integrations" },
        ]}
      />

      <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Puzzle className="h-6 w-6 text-primary" />
        </span>
        <h2 className="text-base font-semibold">No integrations configured</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          This deployment does not expose integration connections, so none are listed. No connection status or sync data is available.
        </p>
        <Link href="/admin" className="btn btn-secondary mt-2">
          Back to admin <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
