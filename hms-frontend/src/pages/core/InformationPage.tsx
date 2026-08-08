import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Stethoscope, FlaskConical } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { money } from "@/lib/money";
import { searchDoctors, type DoctorRow } from "@/api/appointments";
import { listDiagnosticTests, type DiagnosticTestRow } from "@/api/diagBilling";

const DOCTOR_COLUMNS: ColumnDef<DoctorRow>[] = [
  { key: "name", header: "Name", render: (r) => r.fullName },
  { key: "department", header: "Department", render: (r) => r.departmentName ?? "" },
];

const TEST_COLUMNS: ColumnDef<DiagnosticTestRow>[] = [
  { key: "name", header: "Name", render: (r) => r.name },
  { key: "price", header: "Price", render: (r) => money(r.price) },
];

/**
 * Live for two cards per explicit user request: Total Doctors and Total
 * Test. Clicking either toggles a minimal inline list right below - just
 * Name + Department for doctors, Name + Price for tests, nothing else (no
 * search, no edit actions - that's what Admin > Doctors/Tests are for).
 * Total Cabins/Beds cards removed per explicit user request.
 */
export function InformationPage() {
  const [expanded, setExpanded] = useState<"doctors" | "tests" | null>(null);

  const { data: doctors, isLoading: loadingDoctors } = useQuery({
    queryKey: ["doctors", "all"],
    queryFn: () => searchDoctors({}),
  });

  const { data: tests, isLoading: loadingTests } = useQuery({
    queryKey: ["diagnostic-tests", "all"],
    queryFn: () => listDiagnosticTests(),
  });

  function toggle(section: "doctors" | "tests") {
    setExpanded((current) => (current === section ? null : section));
  }

  return (
    <div>
      <PageHeader title="Information" subtitle="How many doctors and tests the hospital has right now" />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Total Doctors"
          value={doctors?.length ?? 0}
          icon={Stethoscope}
          loading={loadingDoctors}
          onClick={() => toggle("doctors")}
        />
        <StatCard
          label="Total Test"
          value={tests?.length ?? 0}
          icon={FlaskConical}
          loading={loadingTests}
          onClick={() => toggle("tests")}
        />
      </div>

      {expanded === "doctors" && (
        <DataTable
          columns={DOCTOR_COLUMNS}
          rows={doctors ?? []}
          rowKey={(r) => r.id}
          isLoading={loadingDoctors}
          emptyTitle="No doctors yet"
        />
      )}

      {expanded === "tests" && (
        <DataTable
          columns={TEST_COLUMNS}
          rows={tests ?? []}
          rowKey={(r) => r.id}
          isLoading={loadingTests}
          emptyTitle="No tests yet"
        />
      )}
    </div>
  );
}
