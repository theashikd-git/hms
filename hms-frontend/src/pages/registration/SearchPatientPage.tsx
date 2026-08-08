// File: hms-frontend/src/pages/SearchPatientPage.tsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/shared/DataTable";
import { describeApiError } from "@/lib/errors";
import { startOfDayIso, endOfDayIso } from "@/lib/date";
import { searchPatients, type PatientSearchFilters, type PatientSummary } from "@/api/patients";

const GENDER_OPTIONS = ["Male", "Female", "Other"];
const RELIGION_OPTIONS = ["Islam", "Hinduism", "Christianity", "Buddhism", "Other"];

/** Screen 2: Search Patient. */
export function SearchPatientPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<PatientSearchFilters>({});
  const [hasSearched, setHasSearched] = useState(false);

  // A plain mutation triggered on demand, instead of useQuery({ enabled: false })
  // + a delayed refetch(): that combination refetches using the *previous*
  // render's closure over the filters state, so a search would silently run
  // against last search's filters instead of what was just typed.
  const searchMutation = useMutation({
    mutationFn: (f: PatientSearchFilters) => searchPatients(f),
  });

  function set<K extends keyof PatientSearchFilters>(key: K, val: string) {
    setFilters((f) => ({ ...f, [key]: val || undefined }));
  }

  function handleSearch() {
    setHasSearched(true);
    searchMutation.mutate(filters);
  }

  const columns = [
    { key: "patientNumber", header: "UH ID", render: (r: PatientSummary) => <span className="font-mono text-xs">{r.patientNumber}</span> },
    { key: "fullName", header: "Name", render: (r: PatientSummary) => r.fullName },
    { key: "gender", header: "Sex", render: (r: PatientSummary) => r.gender ?? "" },
    { key: "mobile", header: "Contact No", render: (r: PatientSummary) => r.mobile ?? "" },
    { key: "dateOfBirth", header: "DOB", render: (r: PatientSummary) => r.dateOfBirth ?? "" },
    {
      key: "actions",
      header: "",
      render: (r: PatientSummary) => (
        <button
          className="text-xs font-medium text-brand-600 hover:underline"
          onClick={() => navigate(`/patients/new?id=${r.id}`)}
        >
          Edit
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        <Link to="/patients/new" className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
          New Patient
        </Link>
        <span className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white">Search Patient</span>
      </div>

      <h2 className="mb-4 text-2xl font-semibold">Search Patient</h2>

      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <div>
              <Label>From</Label>
              <Input type="date" onChange={(e) => set("from", e.target.value ? startOfDayIso(e.target.value) : "")} />
            </div>
            <div>
              <Label>To</Label>
              <Input type="date" onChange={(e) => set("to", e.target.value ? endOfDayIso(e.target.value) : "")} />
            </div>
            <div>
              <Label>UH ID</Label>
              <Input onChange={(e) => set("patientNumber", e.target.value)} />
            </div>
            <div>
              <Label>Name</Label>
              <Input onChange={(e) => set("name", e.target.value)} />
            </div>
            <div>
              <Label>Sex</Label>
              <Select onChange={(e) => set("gender", e.target.value)}>
                <option value="">Any</option>
                {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
              </Select>
            </div>
            <div>
              <Label>Religion</Label>
              <Select onChange={(e) => set("religion", e.target.value)}>
                <option value="">Any</option>
                {RELIGION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </div>
            <div>
              <Label>Contact No</Label>
              <Input onChange={(e) => set("mobile", e.target.value)} />
            </div>
            <div>
              <Label>Address</Label>
              <Input onChange={(e) => set("address", e.target.value)} />
            </div>
            <div>
              <Label>DOB</Label>
              <Input type="date" onChange={(e) => set("dateOfBirth", e.target.value)} />
            </div>
          </div>
          <Button className="mt-4" onClick={handleSearch} disabled={searchMutation.isPending}>
            {searchMutation.isPending ? "Searching…" : "Search"}
          </Button>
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
          emptyTitle={hasSearched ? "No results" : "Enter filters and search"}
          emptyDescription={hasSearched ? "Adjust the filters and try again." : "Use the fields above, then press Search."}
        />
      )}
    </div>
  );
}