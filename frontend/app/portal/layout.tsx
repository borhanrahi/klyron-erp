"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, FileText, ShoppingCart, CreditCard, MessageSquare,
  FolderOpen, LogOut, Menu, X,
} from "lucide-react";

const portalNavigation = [
  { name: "Overview", href: "/portal", icon: LayoutDashboard },
  { name: "Invoices", href: "/portal/invoices", icon: FileText },
  { name: "Orders", href: "/portal/orders", icon: ShoppingCart },
  { name: "Payments", href: "/portal/payments", icon: CreditCard },
  { name: "Quotations", href: "/portal/quotations", icon: FileText },
  { name: "Documents", href: "/portal/documents", icon: FolderOpen },
  { name: "Support", href: "/portal/tickets", icon: MessageSquare },
];

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  function signOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/login";
  }

  const nav = (
    <nav aria-label="Customer portal" className="flex flex-col gap-0.5">
      {portalNavigation.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] transition-colors ${
              active ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <a href="#main-content" className="skip-link">Skip to content</a>

      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-border px-4">
          <span className="brand-mark"><img src="/favicon.svg" alt="" className="h-5 w-5" /></span>
          <span className="flex flex-col leading-tight">
            <span className="text-[13px] font-bold tracking-[-0.02em]">Klyron</span>
            <span className="text-[11px] text-muted-foreground">Customer portal</span>
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">{nav}</div>
        <div className="shrink-0 border-t border-border p-3">
          <button type="button" onClick={signOut} className="btn btn-ghost w-full justify-start">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-4 md:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open navigation" className="btn btn-ghost h-9 w-9 px-0">
            <Menu className="h-5 w-5" />
          </button>
          <span className="flex items-center gap-2 text-[13px] font-semibold"><span className="brand-mark h-7 w-7"><img src="/favicon.svg" alt="" className="h-4 w-4" /></span> Portal</span>
        </header>

        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 md:px-8 lg:px-10 lg:py-8">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="absolute inset-0 bg-foreground/35 backdrop-blur-[2px]" />
          <div className="absolute inset-y-0 left-0 flex w-[min(280px,86vw)] flex-col bg-card shadow-lg">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
              <span className="text-[13px] font-bold">Klyron portal</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close navigation" className="btn btn-ghost h-9 w-9 px-0">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">{nav}</div>
            <div className="border-t border-border p-3">
              <button type="button" onClick={signOut} className="btn btn-ghost w-full justify-start">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
