import Link from "next/link";
import {
  FileText,
  ShoppingCart,
  CreditCard,
  FolderOpen,
  MessageSquare,
  ArrowUpRight,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";

const sections = [
  {
    title: "Invoices",
    description: "Review and download your invoices.",
    href: "/portal/invoices",
    icon: FileText,
  },
  {
    title: "Orders",
    description: "Track the status of your orders.",
    href: "/portal/orders",
    icon: ShoppingCart,
  },
  {
    title: "Payments",
    description: "View your payment history.",
    href: "/portal/payments",
    icon: CreditCard,
  },
  {
    title: "Quotations",
    description: "Browse quotations prepared for you.",
    href: "/portal/quotations",
    icon: FileText,
  },
  {
    title: "Documents",
    description: "Access shared files and documents.",
    href: "/portal/documents",
    icon: FolderOpen,
  },
  {
    title: "Support",
    description: "Open and follow up on support tickets.",
    href: "/portal/tickets",
    icon: MessageSquare,
  },
];

export default function PortalDashboardPage() {
  return (
    <>
      <PageHeader
        title="Your account"
        description="Invoices, orders, documents and support requests in one place."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.href}
              href={section.href}
              className="panel group flex min-h-[104px] flex-col justify-between p-5 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                <ArrowUpRight className="h-4 w-4 shrink-0 text-border transition-colors group-hover:text-primary" />
              </div>
              <div className="mt-5">
                <h2 className="text-[14px] font-semibold tracking-[-0.01em]">{section.title}</h2>
                <p className="mt-1 text-[12px] text-muted-foreground">{section.description}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
