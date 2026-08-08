// File: hms-frontend/src/pages/DiagRefundPage.tsx
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/shared/PageHeader";
import { describeApiError } from "@/lib/errors";
import { money } from "@/lib/money";
import { getDiagBillByDiagId, createRefundRequest } from "@/api/diagBilling";

/**
 * Step 1-2 of the Diagnostics refund workflow: cashier looks up a confirmed
 * bill by its DIAG ID, then raises a refund request against it (amount +
 * reason) for admin approval - see AdminRefundsPage (Admin > Refund,
 * Diagnosis tab) for the review/approve step. Structural mirror of OpdRefundPage.
 */
export function DiagRefundPage() {
  const [diagIdInput, setDiagIdInput] = useState("");
  const [lookupDiagId, setLookupDiagId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState<{ status: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: bill, isLoading, isError, error: lookupError } = useQuery({
    queryKey: ["diag-bill", lookupDiagId],
    queryFn: () => getDiagBillByDiagId(lookupDiagId!),
    enabled: lookupDiagId != null,
  });

  const requestMutation = useMutation({
    mutationFn: () => createRefundRequest(lookupDiagId!, Number(amount), reason),
    onSuccess: (result) => {
      setError(null);
      setSubmitted({ status: result.status });
    },
    onError: (err) => setError(describeApiError(err, "Couldn't submit the refund request.")),
  });

  function lookup() {
    setSubmitted(null);
    setError(null);
    const n = Number(diagIdInput);
    setLookupDiagId(Number.isFinite(n) && n > 0 ? n : null);
  }

  return (
    <div>
      <PageHeader title="Refund" subtitle="Look up a Diagnostics bill and request a refund for admin approval" />

      <Card className="max-w-lg">
        <CardContent className="space-y-4 p-5">
          <div>
            <Label>DIAG ID</Label>
            <div className="flex gap-2">
              <Input value={diagIdInput} onChange={(e) => setDiagIdInput(e.target.value)} placeholder="e.g. 10045" />
              <Button type="button" variant="outline" onClick={lookup} disabled={!diagIdInput}>Find</Button>
            </div>
          </div>

          {isLoading && <p className="text-sm text-slate-400">Loading…</p>}
          {isError && <p className="text-sm text-red-600">{describeApiError(lookupError, "DIAG ID not found.")}</p>}

          {bill && (
            <>
              <dl className="space-y-1 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
                <div className="flex justify-between"><dt className="text-slate-500">Patient</dt><dd>{bill.patientName}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Net Payable</dt><dd>{money(bill.netPayable)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd className="capitalize">{bill.status.replace("_", " ")}</dd></div>
              </dl>

              {bill.status === "refunded" ? (
                <p className="text-sm text-amber-600">This bill has already been fully refunded.</p>
              ) : submitted ? (
                <p className="text-sm text-green-600">Refund request submitted - awaiting admin approval.</p>
              ) : (
                <>
                  <div>
                    <Label>Refund Amount</Label>
                    <Input type="number" min={0} max={bill.netPayable} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
                  </div>
                  <div>
                    <Label>Reason</Label>
                    <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
                  </div>
                  {error && <p className="text-sm text-red-600">{error}</p>}
                  <Button
                    className="w-full"
                    onClick={() => requestMutation.mutate()}
                    disabled={requestMutation.isPending || !amount || !reason.trim()}
                  >
                    {requestMutation.isPending ? "Submitting…" : "Request Refund"}
                  </Button>
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
