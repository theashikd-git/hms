// File: hms-frontend/src/pages/OpdDailySummaryPage.tsx
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { OpdInvoice } from "@/components/billing/OpdInvoice";
import { todayIso } from "@/lib/date";
import { money } from "@/lib/money";
import { getOpdDailySummary, getOpdBillByNo, type OpdDailySummaryRow, type OpdBillRow } from "@/api/opdBilling";

// Any refund (full or partial) shows as "Refunded" - anything still fully
// collected shows as "Paid", per how the cashier reads this list at a glance.
function statusLabel(status: OpdDailySummaryRow["status"]) {
  return status === "confirmed" ? "Paid" : "Refunded";
}

/**
 * Every OPD bill this cashier confirmed on a given day: OPD ID, patient,
 * amount, doctor. Print is per-row (Printer icon beside Status), not a bulk
 * table print - the daily summary list itself doesn't carry full bill
 * detail (items, totals), so clicking print fetches that one bill and
 * prints it as the standard A4 invoice (see OpdInvoice), same format as
 * OPD's own bill-confirmation screen.
 */
export function OpdDailySummaryPage() {
  const [date, setDate] = useState(todayIso());
  const [printBill, setPrintBill] = useState<OpdBillRow | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["opd-daily-summary", date],
    queryFn: () => getOpdDailySummary(date),
    enabled: !!date,
  });

  const printMutation = useMutation({
    mutationFn: (billNo: number) => getOpdBillByNo(billNo),
    onSuccess: (bill) => setPrintBill(bill),
  });

  return (
    <div>
      <div className="print:hidden">
        <PageHeader title="Daily Summary" subtitle="OPD bills confirmed today" />

        <div className="mb-6 max-w-xs">
          <Label>Date</Label>
          <Input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
        </div>

        <DataTable
          columns={[
            { key: "billNo", header: "OPD ID", render: (r: OpdDailySummaryRow) => r.billNo },
            { key: "patientName", header: "Patient Name", render: (r: OpdDailySummaryRow) => r.patientName },
            { key: "amount", header: "Amount", render: (r: OpdDailySummaryRow) => money(r.amount) },
            { key: "doctorNames", header: "Doctor Name", render: (r: OpdDailySummaryRow) => r.doctorNames || "" },
            {
              key: "status",
              header: "Status",
              render: (r: OpdDailySummaryRow) => (
                <div className="flex items-center gap-2">
                  <Badge tone={r.status === "confirmed" ? "green" : "red"}>{statusLabel(r.status)}</Badge>
                  <button
                    type="button"
                    onClick={() => printMutation.mutate(r.billNo)}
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
          rowKey={(r) => String(r.billNo)}
          isLoading={isLoading}
          isError={isError}
          emptyTitle="No bills confirmed on this date"
        />
      </div>

      {/* Printable invoice - full A4 page (see OpdInvoice), one bill at a time. */}
      {printBill && <OpdInvoice bill={printBill} autoPrint />}
    </div>
  );
}
