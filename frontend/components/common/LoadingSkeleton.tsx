import type { CSSProperties } from "react";

type SkeletonVariant = "page" | "table" | "cards" | "detail" | "inline";

interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  rows?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Loading placeholder for data that is being fetched. It reserves the real
 * layout so the page does not jump when the response arrives.
 */
export function LoadingSkeleton({
  variant = "page",
  rows = 5,
  className = "",
  style,
}: LoadingSkeletonProps) {
  if (variant === "inline") {
    return <span className={`skeleton inline-block h-4 w-24 align-middle ${className}`} style={style} role="status" aria-label="Loading" />;
  }

  if (variant === "table") {
    return (
      <div className={`panel overflow-hidden ${className}`} style={style} role="status" aria-label="Loading data">
        <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-4 w-20" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-6 px-6 py-4">
              <div className="skeleton h-4 w-[28%]" />
              <div className="skeleton h-4 w-[18%]" />
              <div className="skeleton ml-auto h-4 w-16" />
              <div className="skeleton h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div className={`grid grid-cols-1 gap-4 xs:grid-cols-2 xl:grid-cols-4 ${className}`} style={style} role="status" aria-label="Loading data">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="panel p-5">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton mt-6 h-8 w-32" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className={`space-y-5 ${className}`} style={style} role="status" aria-label="Loading data">
        <div className="skeleton h-8 w-64" />
        <div className="skeleton h-4 w-96 max-w-full" />
        <div className="panel mt-6 space-y-4 p-6">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-6">
              <div className="skeleton h-4 w-32" />
              <div className="skeleton h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-5 ${className}`} style={style} role="status" aria-label="Loading data">
      <div className="skeleton h-8 w-56" />
      <div className="skeleton h-4 w-80 max-w-full" />
      <LoadingSkeleton variant="cards" />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2"><LoadingSkeleton variant="table" rows={4} /></div>
        <LoadingSkeleton variant="table" rows={4} />
      </div>
    </div>
  );
}
