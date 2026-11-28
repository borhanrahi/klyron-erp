"use client";

import { PageHeader } from "@/components/common/PageHeader";
import Link from "next/link";
import { Layout, ArrowLeft } from "lucide-react";

export default function NewFormPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Create Form"
        description="Build a custom form with fields for data collection."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Form Builder", href: "/admin/form-builder" },
          { label: "New Form" },
        ]}
        icon={<Layout className="h-6 w-6 text-primary" />}
        actions={
          <Link href="/admin/form-builder" className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" /> Back to forms
          </Link>
        }
      />

      <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Layout className="h-6 w-6 text-primary" />
        </span>
        <h2 className="text-base font-semibold">Form builder is unavailable</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          This deployment has no form storage endpoint, so new forms cannot be saved. No form has been created.
        </p>
        <Link href="/admin/form-builder" className="btn btn-secondary mt-2">Back to forms</Link>
      </div>
    </div>
  );
}
