import {
  Users,
  ShieldCheck,
  GitBranch,
  Building2,
  ScrollText,
  Workflow,
  LayoutTemplate,
  Plug,
  Settings2,
} from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function AdminOverviewPage() {
  return (
    <ModuleHub
      title="Administration"
      description="Manage users, access, and workspace configuration."
      icon={<ShieldCheck className="h-6 w-6 text-primary" />}
      links={[
        { title: "Users", description: "Manage user accounts and access.", href: "/admin/users", icon: Users },
        { title: "Roles", description: "Configure roles and permissions.", href: "/admin/roles", icon: ShieldCheck },
        { title: "Branches", description: "Maintain branch locations.", href: "/admin/branches", icon: GitBranch },
        { title: "Company", description: "Company profile and details.", href: "/admin/company", icon: Building2 },
        { title: "Audit Logs", description: "Review activity history.", href: "/admin/audit-logs", icon: ScrollText },
        { title: "Workflows", description: "Configure approval workflows.", href: "/admin/workflows", icon: Workflow },
        { title: "Form Builder", description: "Design custom forms.", href: "/admin/form-builder", icon: LayoutTemplate },
        { title: "Integrations", description: "Connect external services.", href: "/admin/integrations", icon: Plug },
        { title: "Settings", description: "Administrative preferences.", href: "/admin/settings", icon: Settings2 },
      ]}
    />
  );
}
