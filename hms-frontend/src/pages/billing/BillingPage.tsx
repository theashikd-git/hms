// File: hms-frontend/src/pages/BillingPage.tsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { BillingTabs } from "@/components/shared/BillingTabs";
import { describeApiError } from "@/lib/errors";
import { money } from "@/lib/money";
import * as opd from "@/api/opdBilling";
import * as diag from "@/api/diagBilling";

type Module = "OPD" | "Diagnostics";

// One row per closed-but-unreceived register, tagged with which module it
// came from so Receive can be routed to the right API and the queue can
// show OPD and Diagnostics handovers side by side.
interface HandoverRow {
  module: Module;
  register: opd.CashRegisterRow | diag.CashRegisterRow;
}

/**
 * Billing & Account "Cash Handovers" - per explicit user request: when a
 * cashier closes their OPD or Diagnostics cash register, the counted cash
 * is physically handed to Billing & Account, and someone here confirms
 * receipt by entering the amount actually received. Until that happens,
 * the same cashier cannot open a new register in that module (enforced
 * backend-side - see CashRegisterService.open() / DiagCashRegisterService.open()).
 * Not its own backend package - like Admin, this is a frontend grouping
 * over OPD's and Diagnostics' own cash-register endpoints.
 */
export function BillingPage() {
  const queryClient = useQueryClient();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const { data: opdPending, isLoading: loadingOpd, isError: errorOpd } = useQuery({
    queryKey: ["billing-handovers", "opd", "pending"],
    queryFn: opd.listPendingHandovers,
  });

  const { data: diagPending, isLoading: loadingDiag, isError: errorDiag } = useQuery({
    queryKey: ["billing-handovers", "diagnostics", "pending"],
    queryFn: diag.listPendingHandovers,
  });

  const isLoading = loadingOpd || loadingDiag;
  const isError = errorOpd || errorDiag;

  const rows: HandoverRow[] = [
    ...(opdPending ?? []).map((register) => ({ module: "OPD" as Module, register })),
    ...(diagPending ?? []).map((register) => ({ module: "Diagnostics" as Module, register })),
  ].sort((a, b) => (a.register.closedAt ?? "").localeCompare(b.register.closedAt ?? ""));

  const receiveMutation = useMutation({
    mutationFn: ({ module, id, amount, note }: { module: Module; id: string; amount: number; note?: string }) =>
      module === "OPD" ? opd.receiveHandover(id, amount, note) : diag.receiveHandover(id, amount, note),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["billing-handovers"] });
    },
    onError: (err) => setError(describeApiError(err, "Couldn't receive this handover.")),
  });

  function receive(row: HandoverRow) {
    const key = row.register.id;
    const amount = Number(amounts[key]);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Enter a valid received amount.");
      return;
    }
    receiveMutation.mutate({ module: row.module, id: row.register.id, amount, note: notes[key] });
  }

  function row({ module, register }: HandoverRow) {
    const key = register.id;
    const expected = register.closingBalance ?? 0;
    const enteredAmount = amounts[key] !== undefined && amounts[key] !== "" ? Number(amounts[key]) : null;
    const variance = enteredAmount !== null ? enteredAmount - expected : null;

    return (
      <Card key={key}>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone={module === "OPD" ? "blue" : "amber"}>{module}</Badge>
                <p className="font-medium">{register.cashierName || "Unknown cashier"}</p>
              </div>
              <p className="text-sm text-slate-500">
                Closed {register.closedAt ? new Date(register.closedAt).toLocaleString() : ""}
              </p>
            </div>
            <p className="text-lg font-semibold">{money(expected)}</p>
          </div>

          <dl className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
            <div><dt className="text-slate-500">Opening</dt><dd>{money(register.openingBalance)}</dd></div>
            <div><dt className="text-slate-500">Collected</dt><dd>{money(register.totalCollected ?? 0)}</dd></div>
            <div><dt className="text-slate-500">Refunded</dt><dd>{money(register.totalRefunded ?? 0)}</dd></div>
          </dl>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Amount Received</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={amounts[key] ?? ""}
                onChange={(e) => setAmounts((a) => ({ ...a, [key]: e.target.value }))}
                placeholder={String(expected)}
              />
            </div>
            <div>
              <Label>Note (optional)</Label>
              <Textarea
                value={notes[key] ?? ""}
                onChange={(e) => setNotes((n) => ({ ...n, [key]: e.target.value }))}
              />
            </div>
          </div>

          {variance !== null && variance !== 0 && (
            <p className="text-sm text-amber-600">
              Variance: {variance > 0 ? "+" : ""}{money(variance)} vs. expected {money(expected)}
            </p>
          )}

          <Button onClick={() => receive({ module, register })} disabled={receiveMutation.isPending}>
            {receiveMutation.isPending ? "Receiving…" : "Receive"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      <BillingTabs />
      <PageHeader
        title="Billing & Account"
        subtitle="Receive cash handovers from OPD and Diagnostics once their registers are closed"
      />
      {isLoading && <p className="text-sm text-slate-400">Loading…</p>}
      {isError && <p className="text-sm text-red-600">{describeApiError(null, "Couldn't load pending handovers.")}</p>}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {!isLoading && rows.length === 0 && (
        <EmptyState title="No pending handovers" description="Every closed register has been received." />
      )}
      {rows.length > 0 && <div className="space-y-4">{rows.map(row)}</div>}
    </div>
  );
}
