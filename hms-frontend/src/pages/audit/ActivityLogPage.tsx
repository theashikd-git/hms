// File: hms-frontend/src/pages/ActivityLogPage.tsx
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { AdminTabs } from "@/components/shared/AdminTabs";
import { describeApiError } from "@/lib/errors";
import { todayIso } from "@/lib/date";
import { searchAuditLogs, type AuditLogRow } from "@/api/auditLog";

const MODULE_TONES: Record<string, "blue" | "amber" | "green" | "red" | "neutral"> = {
  Registration: "blue",
  Appointments: "amber",
  "OPD Billing": "green",
  "Diagnostics Billing": "amber",
  "Billing & Account": "green",
  Admin: "neutral",
};

/**
 * Admin > Activity Log - per explicit user request: "make a activity log
 * for record all the things, like anythings they change it will recorded".
 * Every create/edit/void across every module writes one row (see
 * AuditLogService on the backend); this screen searches them by date range
 * plus OPD ID / HID / DIAG ID / Username-Name, per the user's exact spec:
 * "in the top there will be a search option of the date from and to, opd
 * id, hdi, diag id and username or name".
 */
export function ActivityLogPage() {
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [hid, setHid] = useState("");
  const [opdId, setOpdId] = useState("");
  const [diagId, setDiagId] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [name, setName] = useState("");

  // Debounce the name filter - same 400ms pattern used elsewhere in this app.
  useEffect(() => {
    const t = setTimeout(() => setName(nameInput.trim()), 400);
    return () => clearTimeout(t);
  }, [nameInput]);

  const rangeValid = fromDate && toDate && fromDate <= toDate;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["activity-log", fromDate, toDate, hid, opdId, diagId, name],
    queryFn: () =>
      searchAuditLogs({
        from: fromDate,
        to: toDate,
        hid: hid.trim() || undefined,
        opdId: opdId.trim() ? Number(opdId.trim()) : undefined,
        diagId: diagId.trim() ? Number(diagId.trim()) : undefined,
        name: name || undefined,
      }),
    enabled: !!rangeValid,
  });

  const columns: ColumnDef<AuditLogRow>[] = [
    { key: "occurredAt", header: "Date", render: (r) => new Date(r.occurredAt).toLocaleString() },
    { key: "module", header: "Module", render: (r) => <Badge tone={MODULE_TONES[r.module] ?? "neutral"}>{r.module}</Badge> },
    { key: "action", header: "Action", render: (r) => r.action },
    { key: "username", header: "Username", render: (r) => r.performedByName || "" },
    { key: "log", header: "Log", render: (r) => <span className="whitespace-pre-wrap">{r.logDetail}</span> },
  ];

  return (
    <div>
      <AdminTabs />
      <PageHeader
        title="Activity Log"
        subtitle="Every create, edit, or void across every module - who did it, when, and what changed"
      />

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <Label>From Date</Label>
          <Input type="date" value={fromDate} max={toDate || todayIso()} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div>
          <Label>To Date</Label>
          <Input type="date" value={toDate} min={fromDate} max={todayIso()} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div>
          <Label>OPD ID</Label>
          <Input value={opdId} onChange={(e) => setOpdId(e.target.value)} inputMode="numeric" placeholder="OPD ID" />
        </div>
        <div>
          <Label>HID</Label>
          <Input value={hid} onChange={(e) => setHid(e.target.value)} placeholder="Patient HID" />
        </div>
        <div>
          <Label>DIAG ID</Label>
          <Input value={diagId} onChange={(e) => setDiagId(e.target.value)} inputMode="numeric" placeholder="DIAG ID" />
        </div>
        <div>
          <Label>Username / Name</Label>
          <Input value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Who did it" />
        </div>
      </div>

      {!rangeValid && <p className="mb-4 text-sm text-red-600">From Date must be on or before To Date.</p>}
      {isError && <p className="mb-4 text-sm text-red-600">{describeApiError(null, "Couldn't load the activity log.")}</p>}

      {rangeValid && (
        <DataTable
          columns={columns}
          rows={data ?? []}
          rowKey={(r) => r.id}
          isLoading={isLoading}
          isError={isError}
          emptyTitle="No activity in this range"
        />
      )}
    </div>
  );
}
