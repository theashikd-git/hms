import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  loading,
  onClick,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  loading?: boolean;
  /** When set, the whole card becomes clickable - e.g. "Total Doctors" -> the Doctors list. */
  onClick?: () => void;
}) {
  return (
    <Card
      onClick={onClick}
      className={cn(onClick && "cursor-pointer transition-shadow hover:shadow-md")}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
        <CardTitle>{label}</CardTitle>
        <Icon className="h-4 w-4 text-slate-400" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{loading ? "…" : value}</div>
      </CardContent>
    </Card>
  );
}
