import { Megaphone, MessageSquare } from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function CrmOverviewPage() {
  return (
    <ModuleHub
      title="CRM"
      description="Track campaigns and customer inquiries."
      icon={<Megaphone className="h-6 w-6 text-primary" />}
      links={[
        { title: "Campaigns", description: "Plan and monitor campaigns.", href: "/crm/campaigns", icon: Megaphone },
        { title: "Inquiries", description: "Follow up on customer inquiries.", href: "/crm/inquiries", icon: MessageSquare },
      ]}
    />
  );
}
