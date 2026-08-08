import type { LucideIcon } from "lucide-react";
import { PlugZap } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
}

/** Shown when a list is empty OR when a module's backend isn't wired up yet. */
export function EmptyState({ icon: Icon = PlugZap, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">
      <Icon className="h-8 w-8 text-slate-400" />
      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{title}</p>
      {description && <p className="max-w-sm text-xs text-slate-400">{description}</p>}
    </div>
  );
}
