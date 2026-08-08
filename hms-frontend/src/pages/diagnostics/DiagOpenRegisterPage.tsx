// File: hms-frontend/src/pages/DiagOpenRegisterPage.tsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shared/PageHeader";
import { describeApiError } from "@/lib/errors";
import { money } from "@/lib/money";
import { getActiveCashRegister, openCashRegister } from "@/api/diagBilling";

/** Start-of-shift screen: opens a new Diagnostics cash register for the current cashier, or shows the one already open. */
export function DiagOpenRegisterPage() {
  const queryClient = useQueryClient();
  const [openingBalance, setOpeningBalance] = useState("0");
  const [error, setError] = useState<string | null>(null);

  const { data: active, isLoading } = useQuery({
    queryKey: ["diag-cash-register", "active"],
    queryFn: getActiveCashRegister,
  });

  const openMutation = useMutation({
    mutationFn: () => openCashRegister(Number(openingBalance)),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["diag-cash-register", "active"] });
    },
    onError: (err) => setError(describeApiError(err, "Couldn't open the register.")),
  });

  return (
    <div>
      <PageHeader title="Open Cash Register" subtitle="Start of shift - set the opening cash balance in your drawer" />

      {isLoading && <p className="text-sm text-slate-400">Loading…</p>}

      {!isLoading && active && (
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-green-600">You already have an open register.</p>
            <dl className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex justify-between"><dt>Opened at</dt><dd>{new Date(active.openedAt).toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>Opening balance</dt><dd>{money(active.openingBalance)}</dd></div>
            </dl>
          </CardContent>
        </Card>
      )}

      {!isLoading && !active && (
        <Card>
          <CardContent className="max-w-sm space-y-4 p-5">
            <div>
              <Label>Opening balance</Label>
              <Input type="number" min={0} step="0.01" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button className="w-full" onClick={() => openMutation.mutate()} disabled={openMutation.isPending}>
              {openMutation.isPending ? "Opening…" : "Open Register"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
