import { Package, Boxes, Warehouse, SlidersHorizontal } from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function InventoryOverviewPage() {
  return (
    <ModuleHub
      title="Inventory"
      description="Items, stock levels, warehouses, and adjustments."
      icon={<Package className="h-6 w-6 text-primary" />}
      links={[
        { title: "Items", description: "Manage inventory items.", href: "/inventory/items", icon: Package },
        { title: "Stock", description: "View stock by warehouse.", href: "/inventory/stock", icon: Boxes },
        { title: "Warehouses", description: "Manage warehouse locations.", href: "/inventory/warehouses", icon: Warehouse },
        { title: "Adjustments", description: "Record stock adjustments.", href: "/inventory/adjustments", icon: SlidersHorizontal },
      ]}
    />
  );
}
