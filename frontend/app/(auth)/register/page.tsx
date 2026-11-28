"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Check } from "lucide-react";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    company: "",
    password: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1"}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: formData.fullName,
          email: formData.email,
          company_name: formData.company || undefined,
          password: formData.password,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ detail: "Registration failed" }));
        setError(body.detail || "Registration failed. Check the details and try again.");
        setLoading(false);
        return;
      }
      setDone(true);
      setLoading(false);
    } catch {
      setError("The API server is unreachable. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
      <div className="w-full max-w-[440px]">
        <Link href="/login" className="mb-10 inline-flex items-center gap-2.5" aria-label="Klyron ERP">
          <img src="/klyron-logo-color.svg" alt="" className="h-auto w-[180px] dark:hidden" /><img src="/klyron-logo-dark.svg" alt="Klyron ERP" className="hidden h-auto w-[180px] dark:block" />
          
        </Link>

        {done ? (
          <div className="panel p-7">
            <span className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-success-light text-success">
              <Check className="h-5 w-5" />
            </span>
            <h1 className="text-[26px] font-bold tracking-[-0.04em]">Account created</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Your account is ready. An administrator needs to assign a workspace and role before you can sign in.
            </p>
            <Link href="/login" className="btn btn-primary mt-6 w-full">
              Go to sign in <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-[30px] font-bold tracking-[-0.04em]">Create an account</h1>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              Your workspace administrator can grant module access after signup.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div>
                <label htmlFor="fullName" className="mb-1.5 block text-[12px] font-medium">Full name</label>
                <input
                  id="fullName" name="name" type="text" autoComplete="name"
                  placeholder="Your name" className="field"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-[12px] font-medium">Work email</label>
                <input
                  id="email" name="email" type="email" autoComplete="email"
                  placeholder="you@company.com" className="field"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="company" className="mb-1.5 block text-[12px] font-medium">
                  Company <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="company" name="organization" type="text" autoComplete="organization"
                  placeholder="Company name" className="field"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-[12px] font-medium">Password</label>
                <div className="relative">
                  <input
                    id="password" name="password" type={showPassword ? "text" : "password"}
                    autoComplete="new-password" placeholder="At least 8 characters" className="field pr-11"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    minLength={8} required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-md border border-danger/25 bg-danger-light px-3 py-2.5 text-[12px] text-danger">{error}</p>
              )}

              <button type="submit" disabled={loading} className="btn btn-primary h-11 w-full">
                {loading ? "Creating account…" : "Create account"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 text-center text-[12px] text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-primary hover:text-primary-hover">Sign in</Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
