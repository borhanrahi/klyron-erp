import {
  FileText,
  ClipboardList,
  Receipt,
  BookOpen,
  List,
  Landmark,
  PieChart,
  BarChart3,
} from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function FinanceOverviewPage() {
  return (
    <ModuleHub
      title="Finance"
      description="Invoicing, expenses, ledger, and reporting."
      icon={<FileText className="h-6 w-6 text-primary" />}
      links={[
        { title: "Invoices", description: "Create and track invoices.", href: "/finance/invoices", icon: FileText },
        { title: "Estimates", description: "Prepare customer estimates.", href: "/finance/estimates", icon: ClipboardList },
        { title: "Expenses", description: "Record and review expenses.", href: "/finance/expenses", icon: Receipt },
        { title: "Journal", description: "Record journal entries.", href: "/finance/journal", icon: BookOpen },
        { title: "Ledger", description: "Browse the general ledger.", href: "/finance/ledger", icon: List },
        { title: "Banking", description: "Manage bank accounts and transactions.", href: "/finance/banking", icon: Landmark },
        { title: "Budgets", description: "Plan and monitor budgets.", href: "/finance/budgets", icon: PieChart },
        { title: "Credit Notes", description: "Manage credit notes.", href: "/finance/credit-notes", icon: FileText },
        { title: "Debit Notes", description: "Manage debit notes.", href: "/finance/debit-notes", icon: Receipt },
        { title: "Reports", description: "Financial statements and reports.", href: "/finance/reports", icon: BarChart3 },
      ]}
    />
  );
}
