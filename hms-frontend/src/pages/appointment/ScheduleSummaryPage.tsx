// File: hms-frontend/src/pages/ScheduleSummaryPage.tsx
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { AppointmentTabs } from "@/components/shared/AppointmentTabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/shared/DataTable";
import { describeApiError } from "@/lib/errors";
import { todayIso } from "@/lib/date";
import { listDoctors, getScheduleSummary, type DoctorScheduleSummaryRow } from "@/api/appointments";

/** Screen 6: Schedule Summary - per-doctor slot totals for a date. */
export function ScheduleSummaryPage() {
  const [date, setDate] = useState(todayIso());
  const [doctorId, setDoctorId] = useState("");

  const { data: doctors } = useQuery({ queryKey: ["doctors"], queryFn: listDoctors });

  const searchMutation = useMutation({
    mutationFn: () => getScheduleSummary(date, doctorId || undefined),
  });

  const columns = [
    { key: "doctor", header: "Doctor", render: (r: DoctorScheduleSummaryRow) => r.doctorName },
    { key: "total", header: "Total Slots", render: (r: DoctorScheduleSummaryRow) => r.totalSlots },
    { key: "booked", header: "Booked", render: (r: DoctorScheduleSummaryRow) => r.booked },
    { key: "reserved", header: "Reserved", render: (r: DoctorScheduleSummaryRow) => r.reserved },
    { key: "available", header: "Available", render: (r: DoctorScheduleSummaryRow) => r.available },
  ];

  return (
    <div>
      <div className="print:hidden">
        <AppointmentTabs />
      </div>

      <h2 className="mb-4 text-2xl font-semibold">Schedule Summary</h2>

      <Card className="mb-6 print:hidden">
        <CardContent className="flex flex-wrap items-end gap-4 p-5">
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Doctor</Label>
            <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {(doctors ?? []).map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
            </Select>
          </div>
          <Button variant="outline" onClick={() => searchMutation.mutate()} disabled={searchMutation.isPending}>
            {searchMutation.isPending ? "Searching…" : "Search"}
          </Button>
          <Button onClick={() => window.print()} disabled={!searchMutation.data?.length}>
            <Printer className="h-4 w-4" /> Print
          </Button>
        </CardContent>
      </Card>

      {searchMutation.isError ? (
        <p className="text-sm text-red-600">{describeApiError(searchMutation.error, "Search failed.")}</p>
      ) : (
        <DataTable
          columns={columns}
          rows={searchMutation.data ?? []}
          rowKey={(r) => r.doctorId}
          isLoading={searchMutation.isPending}
          emptyTitle="No results yet"
          emptyDescription="Pick a date and press Search."
        />
      )}
    </div>
  );
}
