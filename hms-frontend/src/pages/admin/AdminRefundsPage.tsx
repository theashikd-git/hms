// File: hms-frontend/src/pages/AdminRefundsPage.tsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminTabs } from "@/components/shared/AdminTabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { cn } from "@/lib/utils";
import { describeApiError } from "@/lib/errors";
import { money } from "@/lib/money";
import * as opd from "@/api/opdBilling";
import * as diag from "@/api/diagBilling";

type RefundType = "opd" | "diagnostics";
type RefundRow = opd.RefundRequestRow | diag.RefundRequestRow;

const TYPES: { value: RefundType; label: string }[] = [
  { value: "opd", label: "OPD" },
  { value: "diagnostics", label: "Diagnosis" },
];

/**
 * Admin > Refund - per explicit user request: "Make a Refund section on
 * that section there will be two types OPD and Diagnosis". Replaces the
 * previous separate "Refund, OPD" / "Refund, Diagnostics" tabs with one
 * Refund tab that toggles between the two queues - same approve/reject
 * workflow either way, just backed by opdBilling vs diagBilling's API.
 */
export function AdminRefundsPage() {
  const [type, setType] = useState<RefundType>("opd");
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const isOpd = type === "opd";
  const queryKey = isOpd ? ["refund-requests", "pending"] : ["diag-refund-requests", "pending"];

  const { data, isLoading, isError } = useQuery<RefundRow[]>({
    queryKey,
    queryFn: (): Promise<RefundRow[]> =>
      isOpd ? opd.listPendingRefundRequests() : diag.listPendingRefundRequests(),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }): Promise<RefundRow> =>
      isOpd
        ? opd.reviewRefundRequest(id, decision, notes[id])
        : diag.reviewRefundRequest(id, decision, notes[id]),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => setError(describeApiError(err, "Couldn't review this refund request.")),
  });

  function row(r: RefundRow) {
    const idLabel = isOpd ? `OPD ID: ${(r as opd.RefundRequestRow).billNo}` : `DIAG ID: ${(r as diag.RefundRequestRow).diagId}`;
    return (
      <Card key={r.id}>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium">{idLabel}</p>
              <p className="text-sm text-slate-500">Requested {money(r.requestedAmount)} of {money(r.billNetPayable)}</p>
            </div>
            <p className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleString()}</p>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">{r.reason}</p>
          <Textarea
            placeholder="Review note (optional)"
            value={notes[r.id] ?? ""}
            onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
          />
          <div className="flex gap-2">
            <Button
              onClick={() => reviewMutation.mutate({ id: r.id, decision: "approve" })}
              disabled={reviewMutation.isPending}
            >
              Approve
            </Button>
            <Button
              variant="outline"
              onClick={() => reviewMutation.mutate({ id: r.id, decision: "reject" })}
              disabled={reviewMutation.isPending}
            >
              Reject
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      <AdminTabs />
      <PageHeader title="Refund" subtitle="Pending refund requests awaiting your decision - OPD or Diagnosis" />

      <div className="mb-6 flex items-center gap-2">
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setType(t.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              type === t.value
                ? "bg-brand-600 text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-slate-400">Loading…</p>}
      {isError && <p className="text-sm text-red-600">{describeApiError(null, "Couldn't load pending refund requests.")}</p>}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {data && data.length === 0 && <EmptyState title="No pending refund requests" description="Nothing waiting for review right now." />}
      {data && data.length > 0 && <div className="space-y-4">{data.map(row)}</div>}
    </div>
  );
}
