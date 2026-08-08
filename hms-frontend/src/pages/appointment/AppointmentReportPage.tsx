// File: hms-frontend/src/pages/AppointmentReportPage.tsx
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { AppointmentTabs } from "@/components/shared/AppointmentTabs";
import { PrintCard } from "@/components/shared/PrintCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/shared/DataTable";
import { describeApiError } from "@/lib/errors";
import { listDepartments, listDoctors, searchAppointments, type AppointmentRow, type AppointmentSearchFilters } from "@/api/appointments";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

/**
 * Screen 5: Appointment Report. Print is per-appointment (per explicit user
 * request: print should output the patient's specific information, not the
 * whole filtered table) - each row's Printer icon fills the standard
 * PrintCard slip with that appointment's patient details and prints it.
 */
export function AppointmentReportPage() {
  const [filters, setFilters] = useState<AppointmentSearchFilters>({});
  const [printTarget, setPrintTarget] = useState<AppointmentRow | null>(null);

  const { data: departments } = useQuery({ queryKey: ["departments"], queryFn: listDepartments });
  const { data: doctors } = useQuery({ queryKey: ["doctors"], queryFn: listDoctors });

  const searchMutation = useMutation({
    mutationFn: (f: AppointmentSearchFilters) => searchAppointments(f),
  });

  useEffect(() => {
    if (!printTarget) return;
    const t = setTimeout(() => window.print(), 60);
    return () => clearTimeout(t);
  }, [printTarget]);

  function set<K extends keyof AppointmentSearchFilters>(key: K, val: string) {
    setFilters((f) => ({ ...f, [key]: val || undefined }));
  }

  function handleSearch() {
    searchMutation.mutate(filters);
  }

  const columns = [
    { key: "appId", header: "App.Id", render: (r: AppointmentRow) => <span className="font-mono text-xs">{r.appId ?? ""}</span> },
    { key: "when", header: "Date / Time", render: (r: AppointmentRow) => formatDateTime(r.slotStart) },
    { key: "doctor", header: "Doctor", render: (r: AppointmentRow) => r.doctorName },
    { key: "patient", header: "Patient", render: (r: AppointmentRow) => r.patientName },
    { key: "regNo", header: "Reg. No", render: (r: AppointmentRow) => r.patientNumber ?? "" },
    { key: "status", header: "Status", render: (r: AppointmentRow) => r.status },
    { key: "confirmed", header: "Confirmed", render: (r: AppointmentRow) => (r.confirmed ? "Yes" : "No") },
    {
      key: "actions",
      header: "",
      render: (r: AppointmentRow) => (
        <button type="button" onClick={() => setPrintTarget(r)} aria-label="Print this patient's slip" className="text-slate-400 hover:text-slate-600">
          <Printer className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="print:hidden">
        <AppointmentTabs />
      </div>

      <h2 className="mb-4 text-2xl font-semibold print:hidden">Appointment Report</h2>

      <Card className="mb-6 print:hidden">
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4">
          <div>
            <Label>From</Label>
            <Input type="date" onChange={(e) => set("from", e.target.value)} />
          </div>
          <div>
            <Label>To</Label>
            <Input type="date" onChange={(e) => set("to", e.target.value)} />
          </div>
          <div>
            <Label>Department</Label>
            <Select onChange={(e) => set("departmentId", e.target.value)}>
              <option value="">Any</option>
              {(departments ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Speciality</Label>
            <Input onChange={(e) => set("specialty", e.target.value)} />
          </div>
          <div>
            <Label>Doctor</Label>
            <Select onChange={(e) => set("doctorId", e.target.value)}>
              <option value="">Any</option>
              {(doctors ?? []).map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
            </Select>
          </div>
          <div>
            <Label>Patient</Label>
            <Input onChange={(e) => set("patientName", e.target.value)} />
          </div>
          <div>
            <Label>Reg. No</Label>
            <Input onChange={(e) => set("patientRegNo", e.target.value)} />
          </div>
          <div>
            <Label>Token</Label>
            <Input onChange={(e) => set("token", e.target.value)} />
          </div>
          <div className="flex items-end gap-2">
            <Button variant="outline" onClick={handleSearch} disabled={searchMutation.isPending}>
              {searchMutation.isPending ? "Searching…" : "Search"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {searchMutation.isError ? (
        <p className="text-sm text-red-600">{describeApiError(searchMutation.error, "Search failed.")}</p>
      ) : (
        <div className="print:hidden">
          <DataTable
            columns={columns}
            rows={searchMutation.data ?? []}
            rowKey={(r) => r.id}
            isLoading={searchMutation.isPending}
            emptyTitle="No appointments found"
            emptyDescription="Adjust the filters and search again."
          />
        </div>
      )}

      {/* Printable slip - the standard patient-info slip (see PrintCard). */}
      {printTarget && (
        <PrintCard>
          <p className="font-semibold">{printTarget.doctorName}</p>
          <hr className="my-2" />
          <p>App.Id: {printTarget.appId ?? ""}</p>
          <p>Date / Time: {formatDateTime(printTarget.slotStart)}</p>
          <p>Patient: {printTarget.patientName}</p>
          <p>Reg. No: {printTarget.patientNumber ?? ""}</p>
          <p>Contact: {printTarget.patientMobile ?? ""}</p>
          <p>Status: {printTarget.status}</p>
          <p>Confirmed: {printTarget.confirmed ? "Yes" : "No"}</p>
        </PrintCard>
      )}
    </div>
  );
}
