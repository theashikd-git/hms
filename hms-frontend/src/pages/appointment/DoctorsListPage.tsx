// File: hms-frontend/src/pages/DoctorsListPage.tsx
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AppointmentTabs } from "@/components/shared/AppointmentTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/shared/DataTable";
import { describeApiError } from "@/lib/errors";
import { listDepartments, searchDoctors, type DoctorRow, type DoctorSearchFilters } from "@/api/appointments";
import { useAuthStore } from "@/store/auth";

/** Screen 1: Doctors list/search - Admin only (manages doctors). */
export function DoctorsListPage() {
  const hasRole = useAuthStore((s) => s.hasRole);
  const isAdmin = hasRole("ADMIN") || hasRole("SUPER_ADMIN");
  const [filters, setFilters] = useState<DoctorSearchFilters>({});

  const { data: departments } = useQuery({ queryKey: ["departments"], queryFn: listDepartments });

  const searchMutation = useMutation({
    mutationFn: (f: DoctorSearchFilters) => searchDoctors(f),
  });

  // Load the full list on first visit so the screen isn't empty before a search.
  useEffect(() => {
    searchMutation.mutate({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function set<K extends keyof DoctorSearchFilters>(key: K, val: string) {
    setFilters((f) => ({ ...f, [key]: val || undefined }));
  }

  function handleSearch() {
    searchMutation.mutate(filters);
  }

  if (!isAdmin) return <Navigate to="/appointments" replace />;

  const columns = [
    { key: "id", header: "Id", render: (r: DoctorRow) => r.doctorNumber },
    { key: "name", header: "Name", render: (r: DoctorRow) => r.fullName },
    { key: "department", header: "Department", render: (r: DoctorRow) => r.departmentName ?? "" },
    { key: "designation", header: "Designation", render: (r: DoctorRow) => r.designation ?? "" },
    { key: "specialty", header: "Speciality", render: (r: DoctorRow) => r.specialtyName ?? "" },
    {
      key: "actions",
      header: "Actions",
      render: (r: DoctorRow) => (
        <div className="flex gap-3">
          <Link to={`/appointments/setup?doctorId=${r.id}`} className="text-xs font-medium text-brand-600 hover:underline">
            Setups
          </Link>
          <Link to={`/appointments/daily-summary?doctorId=${r.id}`} className="text-xs font-medium text-brand-600 hover:underline">
            Schedule
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AppointmentTabs />
      <PageHeader
        title="Doctors"
        subtitle="Doctor create/edit (including fees) now lives in Admin > Doctors"
      />

      <Card className="mb-6">
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label>Name</Label>
            <Input onChange={(e) => set("name", e.target.value)} />
          </div>
          <div>
            <Label>Dept.</Label>
            <Select onChange={(e) => set("departmentId", e.target.value)}>
              <option value="">Any</option>
              {(departments ?? []).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Desig.</Label>
            <Input onChange={(e) => set("designation", e.target.value)} />
          </div>
          <div>
            <Label>Speciality</Label>
            <Input onChange={(e) => set("specialty", e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button onClick={handleSearch} disabled={searchMutation.isPending}>
              {searchMutation.isPending ? "Searching…" : "Search"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {searchMutation.isError ? (
        <p className="text-sm text-red-600">{describeApiError(searchMutation.error, "Search failed.")}</p>
      ) : (
        <DataTable
          columns={columns}
          rows={searchMutation.data ?? []}
          rowKey={(r) => r.id}
          isLoading={searchMutation.isPending}
          emptyTitle="No doctors found"
          emptyDescription="Adjust the filters, or add a doctor from the Doctor Setup tab."
        />
      )}
    </div>
  );
}
