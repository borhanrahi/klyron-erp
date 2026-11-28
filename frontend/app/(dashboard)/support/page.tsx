import { Ticket, Calendar, BookOpen } from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function SupportOverviewPage() {
  return (
    <ModuleHub
      title="Support"
      description="Tickets, meetings, and the knowledge base."
      icon={<Ticket className="h-6 w-6 text-primary" />}
      links={[
        { title: "Tickets", description: "Manage support requests.", href: "/support/tickets", icon: Ticket },
        { title: "Meetings", description: "Schedule and review meetings.", href: "/support/meetings", icon: Calendar },
        { title: "Knowledge Base", description: "Browse help articles.", href: "/support/knowledge", icon: BookOpen },
      ]}
    />
  );
}
