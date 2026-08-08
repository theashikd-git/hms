import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ModuleDef } from "@/config/modules";

// Static map so Tailwind's compiler can see every class name it needs to keep
// (dynamic string concatenation like `bg-${color}-100` would get purged).
const COLOR_MAP: Record<string, { bg: string; text: string }> = {
  orange: { bg: "bg-orange-100 dark:bg-orange-950/40", text: "text-orange-600 dark:text-orange-400" },
  slate:  { bg: "bg-slate-100 dark:bg-slate-800",       text: "text-slate-600 dark:text-slate-300" },
  blue:   { bg: "bg-blue-100 dark:bg-blue-950/40",      text: "text-blue-600 dark:text-blue-400" },
  red:    { bg: "bg-red-100 dark:bg-red-950/40",        text: "text-red-600 dark:text-red-400" },
  teal:   { bg: "bg-teal-100 dark:bg-teal-950/40",      text: "text-teal-600 dark:text-teal-400" },
  green:  { bg: "bg-green-100 dark:bg-green-950/40",    text: "text-green-600 dark:text-green-400" },
  amber:  { bg: "bg-amber-100 dark:bg-amber-950/40",    text: "text-amber-600 dark:text-amber-400" },
  indigo: { bg: "bg-indigo-100 dark:bg-indigo-950/40",  text: "text-indigo-600 dark:text-indigo-400" },
  purple: { bg: "bg-purple-100 dark:bg-purple-950/40",  text: "text-purple-600 dark:text-purple-400" },
  pink:   { bg: "bg-pink-100 dark:bg-pink-950/40",      text: "text-pink-600 dark:text-pink-400" },
};

/** One tile in the module launcher grid. Disabled ("soon") tiles show a lock and don't navigate. */
export function ModuleTile({ module }: { module: ModuleDef }) {
  const { label, icon: Icon, color, route, status } = module;
  const colors = COLOR_MAP[color] ?? COLOR_MAP.slate;
  const isActive = status === "active";

  const content = (
    <div
      className={cn(
        "group relative flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-all",
        isActive
          ? "cursor-pointer border-slate-200 bg-white hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          : "cursor-not-allowed border-slate-100 bg-slate-50 opacity-60 dark:border-slate-800/60 dark:bg-slate-900/40"
      )}
    >
      <div className={cn("flex h-12 w-12 items-center justify-center rounded-full", colors.bg)}>
        <Icon className={cn("h-6 w-6", colors.text)} />
      </div>
      <span className="text-xs font-medium leading-tight text-slate-700 dark:text-slate-200">
        {label}
      </span>
      {!isActive && (
        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <Lock className="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );

  if (!isActive) {
    return <div title={`${label} - coming soon`}>{content}</div>;
  }

  return (
    <Link to={route} aria-label={label}>
      {content}
    </Link>
  );
}
