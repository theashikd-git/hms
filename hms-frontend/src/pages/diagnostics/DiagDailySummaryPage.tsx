// File: hms-frontend/src/pages/DiagDailySummaryPage.tsx
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { DiagInvoice } from "@/components/billing/DiagInvoice";
import { todayIso } from "@/lib/date";
import { money } from "@/lib/money";
import { getDiagDailySummary, getDiagBillByDiagId, type DiagDailySummaryRow, type DiagBillRow } from "@/api/diagBilling";

// Any refund (full or partial) shows as "Refunded" - anything still fully
// collected shows as "Paid", same convention as OpdDailySummaryPage.
function statusLabel(status: DiagDailySummaryRow["status"]) {
  return status === "confirmed" ? "Paid" : "Refunded";
}

/**
 * Every Diagnostics bill this cashier confirmed on a given day: DIAG ID,
 * patient, amount, test. Print is per-row (Printer icon beside Status), not
 * a bulk table print - mirrors OpdDailySummaryPage: clicking print fetches
 * that one bill's full detail and prints it as the standard A4 invoice (see
 * DiagInvoice).
 */
export function DiagDailySummaryPage() {
  const [date, setDate] = useState(todayIso());
  const [printBill, setPrintBill] = useState<DiagBillRow | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["diag-daily-summary", date],
    queryFn: () => getDiagDailySummary(date),
    enabled: !!date,
  });

  const printMutation = useMutation({
    mutationFn: (diagId: number) => getDiagBillByDiagId(diagId),
    onSuccess: (bill) => setPrintBill(bill),
  });

  return (
    <div>
      <div className="print:hidden">
        <PageHeader title="Daily Summary" subtitle="Diagnostics bills confirmed today" />

        <div className="mb-6 max-w-xs">
          <Label>Date</Label>
          <Input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
        </div>

        <DataTable
          columns={[
            { key: "diagId", header: "DIAG ID", render: (r: DiagDailySummaryRow) => r.diagId },
            { key: "patientName", header: "Patient Name", render: (r: DiagDailySummaryRow) => r.patientName },
            { key: "amount", header: "Amount", render: (r: DiagDailySummaryRow) => money(r.amount) },
            { key: "testNames", header: "Test Name", render: (r: DiagDailySummaryRow) => r.testNames || "" },
            {
              key: "status",
              header: "Status",
              render: (r: DiagDailySummaryRow) => (
                <div className="flex items-center gap-2">
                  <Badge tone={r.status === "confirmed" ? "green" : "red"}>{statusLabel(r.status)}</Badge>
                  <button
                    type="button"
                    onClick={() => printMutation.mutate(r.diagId)}
                    aria-label="Print this bill"
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
          rows={data ?? []}
          rowKey={(r) => String(r.diagId)}
          isLoading={isLoading}
          isError={isError}
          emptyTitle="No bills confirmed on this date"
        />
      </div>

      {/* Printable invoice - full A4 page (see DiagInvoice), one bill at a time. */}
      {printBill && <DiagInvoice bill={printBill} autoPrint />}
    </div>
  );
}
