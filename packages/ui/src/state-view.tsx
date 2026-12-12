import * as React from "react";
import { AlertCircle, CheckCircle2, Inbox, Loader2 } from "lucide-react";
import { cn } from "./cn";

export type ViewStateKind = "loading" | "empty" | "error" | "success";

export interface StateViewProps {
  kind: ViewStateKind;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const iconMap: Record<ViewStateKind, React.ReactNode> = {
  loading: <Loader2 className="h-5 w-5 animate-spin text-[#647D91]" aria-hidden="true" />,
  empty: <Inbox className="h-5 w-5 text-[var(--dg-text-secondary)]" aria-hidden="true" />,
  error: <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden="true" />,
  success: <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />,
};

export function StateView({ kind, title, description, action, className }: StateViewProps) {
  const role = kind === "error" ? "alert" : "status";
  return (
    <div
      role={role}
      aria-live={kind === "error" ? "assertive" : "polite"}
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--dg-border)] bg-[var(--dg-surface)] px-6 py-10 text-center",
        className,
      )}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--dg-bg)]">
        {iconMap[kind]}
      </div>
      <h3 className="mt-3 text-sm font-medium text-[var(--dg-text-primary)]">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--dg-text-secondary)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
