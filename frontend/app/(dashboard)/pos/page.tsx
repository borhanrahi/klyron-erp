import { ShoppingCart, History, BarChart3 } from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function PosOverviewPage() {
  return (
    <ModuleHub
      title="Point of Sale"
      description="Run sales at the terminal and review history."
      icon={<ShoppingCart className="h-6 w-6 text-primary" />}
      links={[
        { title: "Terminal", description: "Create new point-of-sale sales.", href: "/pos/terminal", icon: ShoppingCart },
        { title: "History", description: "Review past transactions.", href: "/pos/history", icon: History },
        { title: "Reports", description: "Analyze point-of-sale performance.", href: "/pos/reports", icon: BarChart3 },
      ]}
    />
  );
}
