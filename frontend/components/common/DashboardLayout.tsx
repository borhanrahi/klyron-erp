"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";
import { ThemeProvider } from "./ThemeProvider";
import { PermissionsProvider } from "@/hooks/usePermissions";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sidebarOpen]);

  return (
    <PermissionsProvider>
      <ThemeProvider>
        <a href="#main-content" className="skip-link">Skip to content</a>
        <div className="flex min-h-screen bg-background">
          <div className="hidden md:flex">
            <Sidebar />
          </div>

          {sidebarOpen && (
            <div className="fixed inset-0 z-40 md:hidden">
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setSidebarOpen(false)}
                className="absolute inset-0 bg-foreground/35 backdrop-blur-[2px]"
              />
              <div className="absolute inset-y-0 left-0 flex w-[min(280px,86vw)] bg-card shadow-lg">
                <Sidebar />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close navigation"
                  className="btn btn-ghost absolute right-2 top-3 h-9 w-9 px-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex min-h-screen min-w-0 flex-1 flex-col">
            <TopNav onMenuToggle={() => setSidebarOpen((v) => !v)} />
            <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 md:px-6 lg:px-8 lg:py-8">
              <div className="mx-auto w-full max-w-[1600px]">{children}</div>
            </main>
          </div>
        </div>
      </ThemeProvider>
    </PermissionsProvider>
  );
}
