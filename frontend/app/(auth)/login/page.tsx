"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye, EyeOff, ArrowRight, Check, Copy, ChevronDown,
  ShieldCheck, KeyRound,
} from "lucide-react";

const demoAccounts = [
  { role: "Administrator", email: "demo.admin.f3bd9cc0@klyron.demo.com", password: "Demo-cdcSKxqSwgii" },
  { role: "Manager", email: "sumaiya@klyron.com", password: "password123" },
  { role: "Supervisor", email: "kamal@klyron.com", password: "password123" },
  { role: "HR manager", email: "anisur@klyron.com", password: "password123" },
  { role: "Finance manager", email: "imran@klyron.com", password: "password123" },
  { role: "Employee", email: "rahim@klyron.com", password: "password123" },
];

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remember, setRemember] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [showAccounts, setShowAccounts] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("remembered_email");
    if (saved) {
      setFormData((prev) => ({ ...prev, email: saved }));
      setRemember(true);
    }
  }, []);

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1200);
    } catch {
      setCopied("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1"}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ detail: "Sign in failed" }));
        setError(body.detail || "Those credentials did not match an account.");
        setLoading(false);
        return;
      }

      const data = await res.json();
      localStorage.setItem("token", data.access_token);
      if (data.refresh_token) localStorage.setItem("refresh_token", data.refresh_token);
      if (remember) localStorage.setItem("remembered_email", formData.email);
      else localStorage.removeItem("remembered_email");
      router.push("/dashboard");
    } catch {
      setError("The API server is unreachable. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
      {/* Product panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-ink-canvas p-10 text-on-ink lg:flex xl:p-14">
        <Link href="/login" className="relative flex items-center gap-3" aria-label="Klyron ERP">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-signal"><img src="/favicon.svg" alt="" className="h-5 w-5" /></span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-[-0.02em]">Klyron</span>
            <span className="text-xs text-on-ink-muted">ERP workspace</span>
          </span>
        </Link>

        <div className="relative max-w-2xl py-12">
          <h2 className="text-[clamp(2.25rem,3.6vw,3.5rem)] font-bold leading-[1.06] tracking-[-0.045em] text-balance">
            One workspace for the whole business.
          </h2>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-on-ink-muted">
            Finance, sales, inventory, people and projects, connected in one place.
          </p>

          <div className="login-enter mt-9 overflow-hidden rounded-lg border border-on-ink-rule shadow-lg">
            <img
              src="/product-dashboard.png"
              width={1000}
              height={700}
              alt="Klyron ERP overview showing revenue, customers, orders and financial position"
              className="block h-auto w-full"
            />
          </div>
        </div>

        <p className="relative text-xs text-on-ink-muted">Klyron ERP · Internal workspace</p>
      </section>

      {/* Sign-in panel */}
      <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-9 lg:hidden">
            <Link href="/login" className="flex items-center gap-2.5" aria-label="Klyron ERP">
              <span className="brand-mark"><img src="/favicon.svg" alt="" className="h-5 w-5" /></span>
              <span className="text-sm font-bold tracking-[-0.02em]">Klyron ERP</span>
            </Link>
          </div>

          <h1 className="text-[30px] font-bold tracking-[-0.04em]">Sign in</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">Use your work account to continue.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium">Email address</label>
              <input
                id="email" name="email" type="email" autoComplete="username"
                placeholder="you@company.com" className="field"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium">Password</label>
              <div className="relative">
                <input
                  id="password" name="password" type={showPassword ? "text" : "password"}
                  autoComplete="current-password" placeholder="Enter your password" className="field pr-11"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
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

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="remember" className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <input
                  id="remember" name="remember" type="checkbox" checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                Remember me
              </label>
              <Link href="/forgot-password" className="text-xs font-medium text-primary transition-colors hover:text-primary-hover">
                Forgot password?
              </Link>
            </div>

            {error && (
              <p role="alert" className="rounded-md border border-danger/25 bg-danger-light px-3 py-2.5 text-xs text-danger">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary h-11 w-full">
              {loading ? "Signing in…" : "Sign in"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <section className="mt-8 border-t border-border pt-5">
            <button
              type="button"
              onClick={() => setShowAccounts((v) => !v)}
              aria-expanded={showAccounts}
              className="flex w-full items-center justify-between text-left text-[13px] font-semibold text-foreground"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-primary" />
                Demo accounts
              </span>
              <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${showAccounts ? "rotate-180" : ""}`} />
            </button>
            <p className="mt-1.5 text-xs text-muted-foreground">Pick a role to fill the form, or copy the credentials.</p>

            {showAccounts && (
              <div className="mt-4 space-y-2">
                {demoAccounts.map((acc) => (
                  <div key={acc.email} className="flex items-center gap-1 rounded-md border border-border px-2 py-2 transition-colors hover:border-primary/40">
                    <button
                      type="button"
                      onClick={() => { setFormData({ email: acc.email, password: acc.password }); setError(""); }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block text-xs font-semibold text-primary">{acc.role}</span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">{acc.email}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copy(`${acc.email}:email`, acc.email)}
                      aria-label={`Copy email for ${acc.role}`}
                      className="btn btn-ghost h-8 w-8 shrink-0 px-0"
                    >
                      {copied === `${acc.email}:email` ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copy(`${acc.email}:pass`, acc.password)}
                      aria-label={`Copy password for ${acc.role}`}
                      className="btn btn-ghost h-8 w-8 shrink-0 px-0"
                    >
                      {copied === `${acc.email}:pass` ? <Check className="h-3.5 w-3.5 text-success" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            New to Klyron?{" "}
            <Link href="/register" className="font-medium text-primary transition-colors hover:text-primary-hover">
              Request an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
