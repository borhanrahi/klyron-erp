"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import {
  LayoutDashboard, Users, Package, DollarSign, Briefcase, ShoppingCart,
  HeadphonesIcon, Settings, Plus, ChevronDown, TrendingUp, UserCheck,
  ClipboardList, Building2, FileText, CreditCard, BarChart3, MessageSquare,
  Target, Wrench, Shield, Globe, Bell, Palette, Receipt, Wallet, Banknote,
  PieChart, Truck, Box, Archive, RotateCcw, FileCheck, Handshake, Phone,
  Megaphone, Monitor, History, BarChart2, FolderKanban, Bug, Clock, Ticket,
  Calendar, BookOpen, Heart, GraduationCap, ClipboardCheck, GitBranch,
  ChartNetwork, UserCog, HandCoins,
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navigationGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { name: "Executive dashboard", href: "/dashboard", icon: LayoutDashboard },
      { name: "Team dashboard", href: "/dashboard/team", icon: Users },
      { name: "Activity feed", href: "/dashboard/activity", icon: ClipboardList },
    ],
  },
  {
    label: "Sales",
    items: [
      { name: "Orders", href: "/sales/orders", icon: ShoppingCart },
      { name: "Leads", href: "/sales/leads", icon: Target },
      { name: "Deals", href: "/sales/deals", icon: Handshake },
      { name: "Quotations", href: "/sales/quotations", icon: FileText },
      { name: "Customers", href: "/sales/customers", icon: Users },
      { name: "Contracts", href: "/sales/contracts", icon: FileCheck },
      { name: "Inquiries", href: "/sales/inquiries", icon: Phone },
      { name: "Campaigns", href: "/sales/campaigns", icon: Megaphone },
    ],
  },
  {
    label: "Finance",
    items: [
      { name: "General ledger", href: "/finance/ledger", icon: BookOpen },
      { name: "Invoices", href: "/finance/invoices", icon: Receipt },
      { name: "Journal entries", href: "/finance/journal", icon: FileText },
      { name: "Credit notes", href: "/finance/credit-notes", icon: CreditCard },
      { name: "Debit notes", href: "/finance/debit-notes", icon: Banknote },
      { name: "Estimates", href: "/finance/estimates", icon: PieChart },
      { name: "Banking", href: "/finance/banking", icon: Wallet },
      { name: "Reports", href: "/finance/reports", icon: BarChart3 },
    ],
  },
  {
    label: "Procurement",
    items: [
      { name: "Requisitions", href: "/procurement/requisitions", icon: ClipboardList },
      { name: "RFQs", href: "/procurement/rfq", icon: FileText },
      { name: "Purchase orders", href: "/procurement/purchase-orders", icon: ShoppingCart },
      { name: "Goods received", href: "/procurement/grn", icon: Truck },
      { name: "Suppliers", href: "/procurement/suppliers", icon: Building2 },
    ],
  },
  {
    label: "Inventory",
    items: [
      { name: "Items", href: "/inventory/items", icon: Package },
      { name: "Stock", href: "/inventory/stock", icon: Box },
      { name: "Warehouses", href: "/inventory/warehouses", icon: Archive },
      { name: "Adjustments", href: "/inventory/adjustments", icon: RotateCcw },
    ],
  },
  {
    label: "HR",
    items: [
      { name: "Employees", href: "/hr/employees", icon: Users },
      { name: "Teams", href: "/hr/teams", icon: GitBranch },
      { name: "Org chart", href: "/hr/org-chart", icon: ChartNetwork },
      { name: "Attendance", href: "/hr/attendance", icon: UserCheck },
      { name: "Leave approvals", href: "/hr/leaves", icon: Calendar },
      { name: "Payroll", href: "/hr/payroll", icon: DollarSign },
      { name: "Recruitment", href: "/hr/recruitment", icon: Briefcase },
      { name: "Training", href: "/hr/training", icon: BookOpen },
      { name: "Performance", href: "/hr/performance", icon: TrendingUp },
    ],
  },
  {
    label: "Management",
    items: [
      { name: "Overview", href: "/management", icon: LayoutDashboard },
      { name: "My team", href: "/management/my-team", icon: UserCog },
      { name: "Leave approvals", href: "/management/leaves", icon: Calendar },
      { name: "Loan approvals", href: "/management/loans", icon: HandCoins },
      { name: "Team attendance", href: "/management/attendance", icon: UserCheck },
      { name: "Tasks", href: "/management/tasks", icon: ClipboardList },
      { name: "Performance", href: "/management/performance", icon: TrendingUp },
    ],
  },
  {
    label: "Employee",
    items: [
      { name: "My dashboard", href: "/ess", icon: LayoutDashboard },
      { name: "My profile", href: "/ess/profile", icon: UserCheck },
      { name: "Attendance", href: "/ess/attendance", icon: Clock },
      { name: "Leave", href: "/ess/leave", icon: Calendar },
      { name: "Apply for leave", href: "/ess/leave/apply", icon: Calendar },
      { name: "Payroll", href: "/ess/payroll", icon: DollarSign },
      { name: "Benefits", href: "/ess/benefits", icon: Heart },
      { name: "Documents", href: "/ess/documents", icon: FileText },
      { name: "Assets", href: "/ess/assets", icon: Package },
      { name: "Training", href: "/ess/training", icon: GraduationCap },
      { name: "Performance", href: "/ess/performance", icon: TrendingUp },
      { name: "Apply for loan", href: "/ess/loans", icon: HandCoins },
      { name: "My approvals", href: "/ess/approvals", icon: ClipboardCheck },
      { name: "Requests", href: "/ess/requests", icon: ClipboardList },
      { name: "Support", href: "/ess/support", icon: HeadphonesIcon },
    ],
  },
  {
    label: "CRM",
    items: [
      { name: "Inquiries", href: "/crm/inquiries", icon: MessageSquare },
      { name: "Campaigns", href: "/crm/campaigns", icon: Megaphone },
    ],
  },
  {
    label: "Point of sale",
    items: [
      { name: "Terminal", href: "/pos/terminal", icon: Monitor },
      { name: "History", href: "/pos/history", icon: History },
      { name: "Reports", href: "/pos/reports", icon: BarChart2 },
    ],
  },
  {
    label: "Projects",
    items: [
      { name: "Projects", href: "/projects/projects", icon: FolderKanban },
      { name: "Tasks", href: "/projects/tasks", icon: ClipboardList },
      { name: "Bugs", href: "/projects/bugs", icon: Bug },
      { name: "Timesheets", href: "/projects/timesheets", icon: Clock },
    ],
  },
  {
    label: "Support",
    items: [
      { name: "Tickets", href: "/support/tickets", icon: Ticket },
      { name: "Knowledge base", href: "/support/knowledge", icon: BookOpen },
      { name: "Meetings", href: "/support/meetings", icon: Calendar },
    ],
  },
  {
    label: "Reports",
    items: [{ name: "All reports", href: "/reports", icon: BarChart3 }],
  },
  {
    label: "Administration",
    items: [
      { name: "Company profile", href: "/admin/company", icon: Building2 },
      { name: "Branches", href: "/admin/branches", icon: Globe },
      { name: "Roles & permissions", href: "/admin/roles", icon: Shield },
      { name: "Users", href: "/admin/users", icon: Users },
      { name: "Audit log", href: "/admin/audit-logs", icon: ClipboardList },
      { name: "Workflows", href: "/admin/workflows", icon: GitBranch },
      { name: "Form builder", href: "/admin/form-builder", icon: Wrench },
      { name: "Integrations", href: "/admin/integrations", icon: Globe },
      { name: "System settings", href: "/admin/settings", icon: Settings },
    ],
  },
  {
    label: "Settings",
    items: [
      { name: "Profile", href: "/settings/profile", icon: UserCheck },
      { name: "Billing", href: "/settings/billing", icon: CreditCard },
      { name: "Appearance", href: "/settings/theme", icon: Palette },
      { name: "Notifications", href: "/settings/notifications", icon: Bell },
      { name: "Currencies", href: "/settings/currencies", icon: DollarSign },
    ],
  },
];

const GROUP_PERMISSION_PREFIXES: Record<string, string[]> = {
  Overview: ["dashboard.executive", "dashboard.team", "dashboard.reports"],
  Sales: ["sales.orders", "sales.leads", "sales.deals", "sales.quotations", "sales.customers", "sales.contracts", "sales.campaigns"],
  Finance: ["finance.ledger", "finance.invoices", "finance.journal", "finance.credit_notes", "finance.banking", "finance.estimates"],
  Procurement: ["procurement.requisitions", "procurement.purchase_orders", "procurement.suppliers"],
  Inventory: ["inventory.items", "inventory.stock", "inventory.warehouses", "inventory.adjustments"],
  Management: ["mgmt.dashboard", "mgmt.my_team", "mgmt.leave_approvals", "mgmt.loan_approvals", "mgmt.attendance", "mgmt.tasks", "mgmt.performance"],
  HR: ["hr.employees", "hr.payroll", "hr.recruitment", "hr.training", "hr.performance"],
  Employee: ["ess.profile", "ess.attendance", "ess.leave", "ess.payroll", "ess.loans", "ess.benefits", "ess.documents", "ess.support"],
  CRM: ["crm.inquiries", "crm.campaigns"],
  "Point of sale": ["pos.terminal", "pos.history", "pos.reports"],
  Projects: ["projects.projects", "projects.tasks", "projects.bugs", "projects.timesheets"],
  Support: ["support.tickets", "support.knowledge_base"],
  Administration: ["admin.company", "admin.branches", "admin.roles", "admin.users", "admin.settings", "admin.workflows"],
  Settings: ["settings.profile", "settings.billing", "settings.theme", "settings.notifications"],
};

function isMatch(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function CollapsibleGroup({
  group,
  pathname,
  isOpen,
  onToggle,
}: {
  group: NavGroup;
  pathname: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const hasActive = group.items.some((item) => isMatch(pathname, item.href));

  return (
    <div className="mb-5 last:mb-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <span>{group.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${isOpen ? "" : "-rotate-90"}`}
        />
      </button>
      {isOpen && (
        <div className="mt-1.5 space-y-0.5">
          {group.items.map((item) => {
            const active = isMatch(pathname, item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] transition-colors ${
                  active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className={`h-4 w-4 shrink-0 ${active ? "" : "text-muted-foreground group-hover:text-foreground"}`} />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const navSearchIndex = navigationGroups.flatMap((group) =>
  group.items.map((item) => ({ label: item.name, group: group.label, href: item.href, icon: item.icon }))
);

export function Sidebar() {
  const pathname = usePathname();
  const { canViewAny, loading, error } = usePermissions();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    navigationGroups.forEach((group) => {
      initial[group.label] = group.items.some((item) => isMatch(pathname, item.href));
    });
    if (!Object.values(initial).some(Boolean)) initial.Overview = true;
    return initial;
  });

  // If permissions cannot be loaded, keep navigation usable instead of hiding every module.
  const visibleGroups = loading
    ? []
    : error
      ? navigationGroups
      : navigationGroups.filter((group) => {
          const prefixes = GROUP_PERMISSION_PREFIXES[group.label];
          return !prefixes || canViewAny(prefixes);
        });

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-border bg-card md:sticky md:top-0 md:h-screen">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-border px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="Klyron ERP home">
          <span className="brand-mark"><img src="/favicon.svg" alt="" className="h-5 w-5" /></span>
          <span className="flex flex-col leading-tight">
            <span className="text-[13px] font-bold tracking-[-0.02em] text-foreground">Klyron</span>
            <span className="text-[11px] text-muted-foreground">ERP workspace</span>
          </span>
        </Link>
      </div>

      <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
        {visibleGroups.length === 0 ? (
          <div className="space-y-2 px-3 py-2" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="skeleton h-4 w-full" style={{ opacity: 0.35 }} />
            ))}
          </div>
        ) : (
          visibleGroups.map((group) => (
            <CollapsibleGroup
              key={group.label}
              group={group}
              pathname={pathname}
              isOpen={openGroups[group.label] ?? false}
              onToggle={() => setOpenGroups((prev) => ({ ...prev, [group.label]: !prev[group.label] }))}
            />
          ))
        )}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <Link href="/sales/orders/new" className="btn btn-secondary w-full justify-start">
          <Plus className="h-4 w-4" />
          New order
        </Link>
      </div>
    </aside>
  );
}
