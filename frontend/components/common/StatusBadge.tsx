"use client";

interface StatusBadgeProps {
  status: string;
  variant?: "success" | "warning" | "danger" | "info" | "primary" | "muted";
}

const variantMap = {
  success: "badge-success",
  warning: "badge-warning",
  danger: "badge-danger",
  info: "badge-info",
  primary: "badge-info",
  muted: "badge-neutral",
};

export function StatusBadge({ status, variant = "info" }: StatusBadgeProps) {
  return <span className={`badge ${variantMap[variant]}`}>{status}</span>;
}
