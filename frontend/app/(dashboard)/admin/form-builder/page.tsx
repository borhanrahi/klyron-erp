"use client";

import { PageHeader } from "@/components/common/PageHeader";
import Link from "next/link";
import { Layout, ArrowRight } from "lucide-react";

export default function FormBuilderPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Form Builder"
        description="Create and manage custom forms for data collection."
        icon={<Layout className="h-6 w-6 text-primary" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Form Builder" },
        ]}
      />

      <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Layout className="h-6 w-6 text-primary" />
        </span>
        <h2 className="text-base font-semibold">No forms configured</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Custom form storage is not available in this deployment. No forms have been created for this company.
        </p>
        <Link href="/admin" className="btn btn-secondary mt-2">
          Back to admin <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
