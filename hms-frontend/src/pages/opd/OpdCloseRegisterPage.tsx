// File: hms-frontend/src/pages/OpdCloseRegisterPage.tsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { describeApiError } from "@/lib/errors";
import { money } from "@/lib/money";
import { getActiveCashRegister, getCashCount, closeCashRegister, type CashRegisterRow } from "@/api/opdBilling";

/**
 * End-of-shift screen: shows the system-computed running balance (Cash
 * Count) next to a "physically counted" field the cashier fills in by hand,
 * so a mismatch (till short/over) is visible before confirming the close.
 * The counted amount itself isn't sent to the backend (no column for it -
 * V18's cash_registers only stores the computed closing_balance) - it's a
 * client-side reconciliation aid only.
 */
export function OpdCloseRegisterPage() {
  const queryClient = useQueryClient();
  const [countedAmount, setCountedAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState<CashRegisterRow | null>(null);

  const { data: active, isLoading: loadingActive } = useQuery({
    queryKey: ["cash-register", "active"],
    queryFn: getActiveCashRegister,
  });

  const { data: count, isLoading: loadingCount } = useQuery({
    queryKey: ["cash-register", "cash-count", active?.id],
    queryFn: () => getCashCount(active!.id),
    enabled: !!active,
  });

  const closeMutation = useMutation({
    mutationFn: () => closeCashRegister(active!.id),
    onSuccess: (result) => {
      setError(null);
      setClosed(result);
      queryClient.invalidateQueries({ queryKey: ["cash-register", "active"] });
    },
    onError: (err) => setError(describeApiError(err, "Couldn't close the register.")),
  });

  if (loadingActive) return <p className="text-sm text-slate-400">Loading…</p>;

  if (closed) {
    return (
      <div>
        <PageHeader title="Close Cash Register" subtitle="Register closed" />
        <Card className="max-w-md">
          <CardContent className="space-y-2 p-5 text-sm">
            <p className="text-green-600">Register closed successfully.</p>
            <div className="flex justify-between"><span className="text-slate-500">Total collected</span><span>{money(closed.totalCollected)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Total refunded</span><span>{money(closed.totalRefunded)}</span></div>
            <div className="flex justify-between font-medium"><span>Closing balance</span><span>{money(closed.closingBalance)}</span></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!active) {
    return (
      <div>
        <PageHeader title="Close Cash Register" subtitle="End of shift reconciliation" />
        <EmptyState title="No open register" description="There's nothing to close right now." />
      </div>
    );
  }

  const variance = count && countedAmount !== "" ? Number(countedAmount) - count.runningBalance : null;

  return (
    <div>
      <PageHeader title="Close Cash Register" subtitle="End of shift reconciliation" />
      {loadingCount && <p className="text-sm text-slate-400">Loading…</p>}
      {count && (
        <Card className="max-w-md">
          <CardContent className="space-y-4 p-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Opening balance</dt><dd>{money(count.openingBalance)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Collected</dt><dd>{money(count.totalCollected)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Refunded</dt><dd>{money(count.totalRefunded)}</dd></div>
              <div className="flex justify-between font-medium"><dt>System balance</dt><dd>{money(count.runningBalance)}</dd></div>
            </dl>

            <div>
              <Label>Physically counted cash</Label>
              <Input type="number" min={0} step="0.01" value={countedAmount} onChange={(e) => setCountedAmount(e.target.value)} placeholder="Count your drawer and enter the total" />
            </div>

            {variance !== null && (
              <p className={`text-sm ${variance === 0 ? "text-green-600" : "text-amber-600"}`}>
                {variance === 0 ? "Matches the system balance." : `Variance: ${variance > 0 ? "+" : ""}${money(variance)}`}
              </p>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button className="w-full" onClick={() => closeMutation.mutate()} disabled={closeMutation.isPending}>
              {closeMutation.isPending ? "Closing…" : "Close Register"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
