import { User, Bell, Palette, CreditCard, DollarSign } from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function SettingsOverviewPage() {
  return (
    <ModuleHub
      title="Settings"
      description="Personalize your account and workspace preferences."
      icon={<User className="h-6 w-6 text-primary" />}
      links={[
        { title: "Profile", description: "Update your personal details.", href: "/settings/profile", icon: User },
        { title: "Notifications", description: "Choose what you hear about.", href: "/settings/notifications", icon: Bell },
        { title: "Theme", description: "Adjust the appearance.", href: "/settings/theme", icon: Palette },
        { title: "Billing", description: "Review billing information.", href: "/settings/billing", icon: CreditCard },
        { title: "Currencies", description: "Manage currency settings.", href: "/settings/currencies", icon: DollarSign },
      ]}
    />
  );
}
