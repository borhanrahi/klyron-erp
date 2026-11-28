"use client";

import { useParams } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import Link from "next/link";
import { Layout, ArrowLeft } from "lucide-react";

export default function FormDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Form not found"
        description={`No form is stored for id "${params.id}".`}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Form Builder", href: "/admin/form-builder" },
          { label: "Not found" },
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
        <h2 className="text-base font-semibold">No forms configured</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Custom forms are not stored in this deployment, so no fields or submissions are available.
        </p>
        <Link href="/admin/form-builder" className="btn btn-secondary mt-2">Back to forms</Link>
      </div>
    </div>
  );
}
