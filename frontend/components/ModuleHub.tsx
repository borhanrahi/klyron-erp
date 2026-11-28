import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/common/PageHeader";

export interface ModuleHubLink {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

interface ModuleHubProps {
  title: string;
  description: string;
  icon: ReactNode;
  links: ModuleHubLink[];
}

export function ModuleHub({ title, description, icon, links }: ModuleHubProps) {
  return (
    <>
      <PageHeader title={title} description={description} icon={icon} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className="panel group flex min-h-[104px] flex-col justify-between p-5 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                <ArrowUpRight className="h-4 w-4 shrink-0 text-border transition-colors group-hover:text-primary" />
              </div>
              <div className="mt-5">
                <h2 className="text-[14px] font-semibold tracking-[-0.01em]">{link.title}</h2>
                <p className="mt-1 text-[12px] text-muted-foreground">{link.description}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {links.length === 0 && (
        <div className="panel px-6 py-14 text-center text-[13px] text-muted-foreground">
          Nothing has been added here yet.
        </div>
      )}
    </>
  );
}
