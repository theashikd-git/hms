// File: hms-frontend/src/pages/BillingReportPage.tsx
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { BillingTabs } from "@/components/shared/BillingTabs";
import { describeApiError } from "@/lib/errors";
import { todayIso } from "@/lib/date";
import { money } from "@/lib/money";
import * as opd from "@/api/opdBilling";
import * as diag from "@/api/diagBilling";

type Module = "OPD" | "Diagnostics";

// One row per handover received in the selected range, tagged with which
// module it came from - same merge pattern as BillingPage's pending queue.
interface ReceivedRow {
  module: Module;
  register: opd.CashRegisterRow | diag.CashRegisterRow;
}

/**
 * Billing & Account "Report" - per explicit user request: "the search
 * option will be from date to to date, so that i can search for 5 days or
 * customize, and also make a search option for the username." From/To date
 * range (both default to today - a single-day report is just from == to)
 * plus a debounced free-text search matching either the cashier who handed
 * over the cash or the Billing & Account user who received it.
 */
export function BillingReportPage() {
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [nameInput, setNameInput] = useState("");
  const [name, setName] = useState("");

  // Debounce the name filter so we don't re-query on every keystroke -
  // same 400-500ms pattern used elsewhere in this app (contact/doctor search).
  useEffect(() => {
    const t = setTimeout(() => setName(nameInput.trim()), 400);
    return () => clearTimeout(t);
  }, [nameInput]);

  const rangeValid = fromDate && toDate && fromDate <= toDate;

  const { data: opdReceived, isLoading: loadingOpd, isError: errorOpd } = useQuery({
    queryKey: ["billing-handovers", "opd", "received", fromDate, toDate, name],
    queryFn: () => opd.getReceivedHandovers(fromDate, toDate, name),
    enabled: !!rangeValid,
  });

  const { data: diagReceived, isLoading: loadingDiag, isError: errorDiag } = useQuery({
    queryKey: ["billing-handovers", "diagnostics", "received", fromDate, toDate, name],
    queryFn: () => diag.getReceivedHandovers(fromDate, toDate, name),
    enabled: !!rangeValid,
  });

  const isLoading = loadingOpd || loadingDiag;
  const isError = errorOpd || errorDiag;

  const rows: ReceivedRow[] = [
    ...(opdReceived ?? []).map((register) => ({ module: "OPD" as Module, register })),
    ...(diagReceived ?? []).map((register) => ({ module: "Diagnostics" as Module, register })),
  ].sort((a, b) => (a.register.receivedAt ?? "").localeCompare(b.register.receivedAt ?? ""));

  const totalReceived = rows.reduce((sum, r) => sum + (r.register.receivedAmount ?? 0), 0);
  const opdTotal = (opdReceived ?? []).reduce((sum, r) => sum + (r.receivedAmount ?? 0), 0);
  const diagTotal = (diagReceived ?? []).reduce((sum, r) => sum + (r.receivedAmount ?? 0), 0);

  const columns: ColumnDef<ReceivedRow>[] = [
    { key: "module", header: "Module", render: (r) => <Badge tone={r.module === "OPD" ? "blue" : "amber"}>{r.module}</Badge> },
    { key: "cashier", header: "Cashier", render: (r) => r.register.cashierName || "" },
    { key: "closedAt", header: "Closed At", render: (r) => (r.register.closedAt ? new Date(r.register.closedAt).toLocaleString() : "") },
    { key: "expected", header: "Expected", render: (r) => money(r.register.closingBalance ?? 0) },
    { key: "receivedAmount", header: "Received", render: (r) => money(r.register.receivedAmount ?? 0) },
    {
      key: "variance",
      header: "Variance",
      render: (r) => {
        const variance = (r.register.receivedAmount ?? 0) - (r.register.closingBalance ?? 0);
        if (variance === 0) return <span className="text-slate-400">-</span>;
        return <span className="text-amber-600">{variance > 0 ? "+" : ""}{money(variance)}</span>;
      },
    },
    { key: "receivedBy", header: "Received By", render: (r) => r.register.receivedByName || "" },
    { key: "receivedAt", header: "Received At", render: (r) => (r.register.receivedAt ? new Date(r.register.receivedAt).toLocaleString() : "") },
    { key: "note", header: "Note", render: (r) => r.register.receivedNote || "" },
  ];

  return (
    <div>
      <BillingTabs />
      <PageHeader title="Report" subtitle="Cash handovers Billing & Account received, by date range and cashier/receiver" />

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:max-w-2xl">
        <div>
          <Label>From Date</Label>
          <Input type="date" value={fromDate} max={toDate || todayIso()} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div>
          <Label>To Date</Label>
          <Input type="date" value={toDate} min={fromDate} max={todayIso()} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div>
          <Label>Name</Label>
          <Input
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Cashier or receiver"
          />
        </div>
      </div>

      {!rangeValid && <p className="mb-4 text-sm text-red-600">From Date must be on or before To Date.</p>}
      {isError && <p className="mb-4 text-sm text-red-600">{describeApiError(null, "Couldn't load the report.")}</p>}

      {rangeValid && !isLoading && !isError && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card><CardContent className="p-5"><p className="text-sm text-slate-500">Total Received</p><p className="text-2xl font-semibold">{money(totalReceived)}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-sm text-slate-500">From OPD</p><p className="text-2xl font-semibold">{money(opdTotal)}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-sm text-slate-500">From Diagnostics</p><p className="text-2xl font-semibold">{money(diagTotal)}</p></CardContent></Card>
        </div>
      )}

      {rangeValid && (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.register.id}
          isLoading={isLoading}
          isError={isError}
          emptyTitle="No handovers received in this range"
        />
      )}
    </div>
  );
}
