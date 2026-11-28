"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import {
  Bell, Search, Menu, User, Settings, ChevronRight, LogOut,
  CheckCircle, AlertTriangle, Info, MessageSquare, Clock, X, CornerDownLeft,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { navSearchIndex } from "./Sidebar";
import { apiGet, apiPut } from "@/lib/api";

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  entity_type: string | null;
  entity_id: number | null;
  is_read: boolean;
  created_at: string;
}

const settingsLinks = [
  { label: "Profile", href: "/settings/profile" },
  { label: "Billing", href: "/settings/billing" },
  { label: "Appearance", href: "/settings/theme" },
  { label: "Notifications", href: "/settings/notifications" },
  { label: "Currencies", href: "/settings/currencies" },
];

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function notifIcon(type: string) {
  if (type === "success") return <CheckCircle className="h-4 w-4 text-success" />;
  if (type === "warning" || type === "error") return <AlertTriangle className="h-4 w-4 text-warning" />;
  if (type === "message") return <MessageSquare className="h-4 w-4 text-info" />;
  return <Info className="h-4 w-4 text-primary" />;
}

const entityRoutes: Record<string, (id: number) => string> = {
  sales_order: (id) => `/sales/orders/${id}`,
  order: (id) => `/sales/orders/${id}`,
  invoice: (id) => `/finance/invoices/${id}`,
  lead: (id) => `/sales/leads/${id}`,
  deal: (id) => `/sales/deals/${id}`,
  customer: (id) => `/sales/customers/${id}`,
  ticket: (id) => `/support/tickets/${id}`,
  employee: (id) => `/hr/employees/${id}`,
  item: (id) => `/inventory/items/${id}`,
  purchase_order: (id) => `/procurement/purchase-orders/${id}`,
  project: (id) => `/projects/projects/${id}`,
  task: (id) => `/projects/tasks/${id}`,
};

/** Where a notification should take the user when clicked. */
function notificationTarget(n: Notification): string {
  if (n.link?.startsWith("/")) return n.link;
  if (n.entity_type && n.entity_id && entityRoutes[n.entity_type]) {
    return entityRoutes[n.entity_type](n.entity_id);
  }
  const text = `${n.title} ${n.message}`.toLowerCase();
  const rules: [RegExp, string][] = [
    [/stock|inventory|warehouse/, "/inventory/stock"],
    [/order/, "/sales/orders"],
    [/invoice|payment|receivable/, "/finance/invoices"],
    [/lead/, "/sales/leads"],
    [/deal/, "/sales/deals"],
    [/ticket|support/, "/support/tickets"],
    [/leave|attendance/, "/ess/leave"],
    [/payroll|salary|expense/, "/finance/expenses"],
    [/employee|hr/, "/hr/employees"],
  ];
  for (const [pattern, href] of rules) {
    if (pattern.test(text)) return href;
  }
  return "/settings/notifications";
}

export function TopNav({ onMenuToggle }: { onMenuToggle?: () => void }) {
  const router = useRouter();
  const [userName, setUserName] = useState("Account");
  const [role, setRole] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1"}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.full_name) setUserName(d.full_name);
        if (d.role) setRole(d.role.replace(/_/g, " "));
      })
      .catch(() => {});
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await apiGet<{ items: Notification[]; total: number }>("/admin/notifications", { per_page: "20" });
      const items = res.items || [];
      setNotifications(items);
      setUnreadCount(items.filter((n) => !n.is_read).length);
    } catch {
      /* no permission or not signed in */
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdownOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navSearchIndex.slice(0, 8);
    return navSearchIndex
      .filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setDropdownOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      setQuery("");
      setCursor(0);
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [paletteOpen]);

  function go(href: string) {
    setPaletteOpen(false);
    router.push(href);
  }

  async function markAsRead(id: number) {
    try {
      await apiPut(`/admin/notifications/${id}/read`, {});
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      /* ignore */
    }
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/login";
  }

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-4 md:px-6">
        <button
          type="button"
          onClick={onMenuToggle}
          aria-label="Open navigation"
          className="btn btn-ghost h-9 w-9 shrink-0 px-0 md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <span className="hidden shrink-0 text-[13px] font-semibold text-foreground lg:block">Workspace</span>
        {role && (
          <>
            <span className="hidden text-border lg:block">/</span>
            <span className="hidden text-[13px] capitalize text-muted-foreground lg:block">{role}</span>
          </>
        )}

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="group ml-auto flex h-9 w-full max-w-[300px] items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-[13px] text-muted-foreground transition-colors hover:border-primary/40 lg:ml-8 lg:mr-auto"
          aria-label="Search workspace"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="truncate">Search workspace…</span>
          <kbd className="ml-auto hidden shrink-0 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">⌘ K</kbd>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => { setNotifOpen(!notifOpen); setDropdownOpen(false); }}
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              aria-expanded={notifOpen}
              className="btn btn-ghost h-9 w-9 px-0"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-bold text-white">
                  {unreadCount > 99 ? "99" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <span className="text-[13px] font-semibold">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        for (const n of notifications.filter((item) => !item.is_read)) await markAsRead(n.id);
                      }}
                      className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-[360px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">You&apos;re all caught up.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (!n.is_read) void markAsRead(n.id);
                          setNotifOpen(false);
                          router.push(notificationTarget(n));
                        }}
                        aria-label={`Open ${n.title}`}
                        className={`flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-muted ${
                          n.is_read ? "" : "bg-primary/[0.04]"
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">{notifIcon(n.type)}</span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[13px] ${n.is_read ? "text-muted-foreground" : "font-semibold text-foreground"}`}>
                            {n.title}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground line-clamp-2">{n.message}</span>
                          <span className="mt-1.5 flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                            <Clock className="h-3 w-3" /> {timeAgo(n.created_at)}
                          </span>
                        </span>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>
                    ))
                  )}
                </div>
                {notifications.length > 0 && (
                  <div className="border-t border-border px-4 py-2.5 text-center">
                    <Link href="/settings/notifications" onClick={() => setNotifOpen(false)} className="text-xs font-medium text-primary hover:text-primary-hover">
                      Notification settings
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          <ThemeToggle />

          <div className="mx-1 hidden h-5 w-px bg-border sm:block" />

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => { setDropdownOpen(!dropdownOpen); setNotifOpen(false); }}
              aria-label="Account menu"
              aria-expanded={dropdownOpen}
              className="flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-muted"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-muted font-mono text-[11px] font-semibold text-foreground">
                {initials}
              </span>
              <ChevronRight className={`hidden h-3.5 w-3.5 text-muted-foreground transition-transform sm:block ${dropdownOpen ? "rotate-90" : ""}`} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 rounded-lg border border-border bg-popover py-1 shadow-lg">
                <div className="border-b border-border px-4 py-3">
                  <p className="truncate text-[13px] font-semibold">{userName}</p>
                  <p className="mt-0.5 text-xs capitalize text-muted-foreground">{role}</p>
                </div>
                <div className="py-1">
                  {settingsLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <User className="h-3.5 w-3.5" />
                      {link.label}
                    </Link>
                  ))}
                </div>
                <div className="border-t border-border pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] text-danger transition-colors hover:bg-danger-light"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" onMouseDown={() => setPaletteOpen(false)}>
          <div className="absolute inset-0 bg-foreground/35 backdrop-blur-[2px]" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search workspace"
            onMouseDown={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl overflow-hidden rounded-lg border border-border bg-popover shadow-lg"
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
                  if (e.key === "Enter" && results[cursor]) go(results[cursor].href);
                }}
                placeholder="Search pages and modules…"
                className="h-14 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button type="button" onClick={() => setPaletteOpen(false)} aria-label="Close search" className="btn btn-ghost h-8 w-8 px-0">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[52vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-3 py-10 text-center text-[13px] text-muted-foreground">No matching pages.</p>
              ) : (
                results.map((item, i) => (
                  <button
                    key={item.href}
                    type="button"
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => go(item.href)}
                    className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                      i === cursor ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1 text-[13px] font-medium">{item.label}</span>
                    <span className="text-[11px] text-muted-foreground">{item.group}</span>
                    {i === cursor && <CornerDownLeft className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                ))
              )}
            </div>
            <div className="flex items-center gap-4 border-t border-border px-4 py-2 font-mono text-[10px] text-muted-foreground">
              <span>↑↓ move</span><span>↵ open</span><span>esc close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
