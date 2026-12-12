import * as React from "react";
import { cn } from "./cn";

export interface SpatialPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export function SpatialPanel({ className, elevated = false, ...props }: SpatialPanelProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--dg-border)] bg-[var(--dg-surface)] transition-shadow",
        elevated ? "shadow-[0_8px_24px_rgba(32,33,36,0.06)]" : "shadow-[0_1px_2px_rgba(32,33,36,0.04)]",
        className,
      )}
      {...props}
    />
  );
}
