"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
      <div className="w-full max-w-[440px]">
        <Link href="/login" className="mb-10 inline-flex items-center gap-2.5" aria-label="Klyron ERP">
          <img src="/klyron-logo-color.svg" alt="" className="h-auto w-[180px] dark:hidden" /><img src="/klyron-logo-dark.svg" alt="Klyron ERP" className="hidden h-auto w-[180px] dark:block" />
          
        </Link>

        <h1 className="text-[30px] font-bold tracking-[-0.04em]">Reset your password</h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Password resets are handled by your workspace administrator.
        </p>

        <div className="panel mt-8 p-6">
          <div className="flex items-start gap-3 border-b border-border pb-5">
            <span className="mt-0.5 shrink-0 text-primary"><Mail className="h-4 w-4" /></span>
            <div>
              <h2 className="text-[13px] font-semibold">Tell your administrator your work email</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                They will verify your identity and issue a reset for your account. Self-service reset is not enabled in this workspace.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 pt-5">
            <span className="mt-0.5 shrink-0 text-primary"><ShieldCheck className="h-4 w-4" /></span>
            <div>
              <h2 className="text-[13px] font-semibold">Include your role or employee ID</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                It helps the administrator find the right account when several people share a surname.
              </p>
            </div>
          </div>
        </div>

        <Link href="/login" className="btn btn-secondary mt-6 w-full">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </main>
  );
}
