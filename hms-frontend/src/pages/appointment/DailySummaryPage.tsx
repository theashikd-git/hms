// File: hms-frontend/src/pages/DailySummaryPage.tsx
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { AppointmentTabs } from "@/components/shared/AppointmentTabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { describeApiError } from "@/lib/errors";
import { todayIso } from "@/lib/date";
import { listDoctors, getDailySummary, type DailySlotRow } from "@/api/appointments";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function statusLabel(r: DailySlotRow): string {
  if (r.reserved) return "Reserved";
  if (!r.appointmentId) return "";
  return r.status ? r.status[0].toUpperCase() + r.status.slice(1) : "Booked";
}

function formatFullDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Screen 3: Daily Summary - every slot for a doctor's day, booked or empty. */
export function DailySummaryPage() {
  const [params, setParams] = useSearchParams();

  const doctorId = params.get("doctorId") ?? "";
  const date = params.get("date") ?? todayIso();

  const { data: doctors } = useQuery({ queryKey: ["doctors"], queryFn: listDoctors });
  const doctorName = doctors?.find((d) => d.id === doctorId)?.fullName;

  const summaryQueryKey = ["daily-summary", doctorId, date];
  const { data: rows, isLoading, isError, error } = useQuery({
    queryKey: summaryQueryKey,
    queryFn: () => getDailySummary(doctorId, date),
    enabled: !!doctorId && !!date,
  });

  function update(key: "doctorId" | "date", value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next);
  }

  const columns = [
    { key: "sl", header: "SL", render: (r: DailySlotRow) => <span className="font-mono text-xs">{r.appId ?? ""}</span> },
    { key: "time", header: "Time Slot", render: (r: DailySlotRow) => `${formatTime(r.slotStart)} - ${formatTime(r.slotEnd)}` },
    {
      key: "patient",
      header: "Patient Name",
      render: (r: DailySlotRow) => r.reserved ? <span className="font-medium text-amber-600">Reserved</span> : (r.patientName ?? ""),
    },
    { key: "contact", header: "Contact No.", render: (r: DailySlotRow) => r.patientContact ?? "" },
    { key: "status", header: "Status", render: (r: DailySlotRow) => statusLabel(r) },
  ];

  return (
    <div>
      <div className="print:hidden">
        <AppointmentTabs />

        <Card className="mb-6">
          <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <div>
              <Label>Doctor</Label>
              <Select value={doctorId} onChange={(e) => update("doctorId", e.target.value)}>
                <option value="">Select…</option>
                {(doctors ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.fullName}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => update("date", e.target.value)} />
            </div>
          </CardContent>
        </Card>
      </div>

      {doctorId && (
        <>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              {doctorName ?? "Doctor"} | {formatFullDate(date)}
            </h2>
            <Button variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
          </div>

          {isLoading && <p className="text-sm text-slate-400">Loading…</p>}
          {isError && <p className="text-sm text-red-600">{describeApiError(error, "Couldn't load the daily summary.")}</p>}
          {!isLoading && !isError && (rows ?? []).length === 0 && (
            <p className="text-sm text-slate-400">No schedule for this doctor on this day.</p>
          )}
          {!isLoading && !isError && (rows ?? []).length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                  <tr>
                    {columns.map((c) => <th key={c.key} className="px-4 py-3 font-medium">{c.header}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(rows ?? []).map((r) => (
                    <tr key={r.slotStart} className={r.reserved ? "bg-amber-50/50 text-slate-400 dark:bg-amber-950/10" : r.appointmentId ? "" : "text-slate-400"}>
                      {columns.map((c) => <td key={c.key} className="px-4 py-3">{c.render(r)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
