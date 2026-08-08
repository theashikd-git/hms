// File: hms-frontend/src/pages/DiagCashCountPage.tsx
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { money } from "@/lib/money";
import { getActiveCashRegister, getCashCount } from "@/api/diagBilling";

/** Live cash-in-drawer view for the current Diagnostics shift: opening balance + collected - refunded = running balance. */
export function DiagCashCountPage() {
  const { data: active, isLoading: loadingActive } = useQuery({
    queryKey: ["diag-cash-register", "active"],
    queryFn: getActiveCashRegister,
  });

  const { data: count, isLoading: loadingCount } = useQuery({
    queryKey: ["diag-cash-register", "cash-count", active?.id],
    queryFn: () => getCashCount(active!.id),
    enabled: !!active,
  });

  if (loadingActive) return <p className="text-sm text-slate-400">Loading…</p>;

  if (!active) {
    return (
      <div>
        <PageHeader title="Cash Count" subtitle="Live drawer balance for your current shift" />
        <EmptyState title="No open register" description="Open your cash register first to see a live cash count." />
      </div>
    );
  }

  const rows: [string, string][] = count
    ? [
        ["Opening balance", money(count.openingBalance)],
        ["Collected (confirmed bills)", money(count.totalCollected)],
        ["Refunded (approved refunds)", money(count.totalRefunded)],
        ["Bills confirmed", String(count.billCount)],
        ["Running balance", money(count.runningBalance)],
      ]
    : [];

  return (
    <div>
      <PageHeader title="Cash Count" subtitle="Live drawer balance for your current shift" />
      {loadingCount && <p className="text-sm text-slate-400">Loading…</p>}
      {count && (
        <Card className="max-w-md">
          <CardContent className="p-5">
            <dl className="space-y-2 text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-medium text-slate-700 dark:text-slate-200">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
