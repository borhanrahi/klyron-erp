"use client";

import type { ReactNode } from "react";

interface KPICardProps {
  label: string;
  value: string | number;
  change?: string;
  changeType?: "up" | "down" | "neutral";
  icon: ReactNode;
  color?: "primary" | "success" | "warning" | "accent" | "danger";
}

export function KPICard({
  label,
  value,
  change,
  changeType = "neutral",
  icon,
}: KPICardProps) {
  return (
    <div className="panel group flex min-h-[132px] flex-col justify-between p-5 transition-colors hover:border-primary/30">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
        <span className="shrink-0 text-muted-foreground/60 transition-colors group-hover:text-primary">{icon}</span>
      </div>
      <div className="mt-4">
        <p className="num text-[28px] font-bold leading-none tracking-[-0.04em] text-foreground lg:text-[32px]">{value}</p>
        {change && (
          <p className={`mt-2 text-[11px] font-medium ${
            changeType === "up" ? "text-success" : changeType === "down" ? "text-danger" : "text-muted-foreground"
          }`}>
            {changeType === "up" ? "↑ " : changeType === "down" ? "↓ " : ""}{change}
          </p>
        )}
      </div>
    </div>
  );
}
