// File: hms-frontend/src/pages/AdminDoctorsPage.tsx
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminTabs } from "@/components/shared/AdminTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PhotoCapture } from "@/components/patient/PhotoCapture";
import { describeApiError } from "@/lib/errors";
import { money } from "@/lib/money";
import {
  listDepartments, searchDoctors, createDoctor, updateDoctor,
  type DoctorRow, type DoctorSearchFilters,
} from "@/api/appointments";

interface FormValues {
  fullName: string;
  designation: string;
  degree: string;
  institutionName: string;
  specialty: string;
  bmdcRegNo: string;
  contactNo: string;
  reserveSerials: string;
  departmentId: string;
  unit: string;
  visitingTime: string;
  availableDays: string;
  outdoorFee: string;
  indoorFee: string;
  note: string;
  status: string;
  photoBase64: string;
}

const EMPTY: FormValues = {
  fullName: "", designation: "", degree: "", institutionName: "", specialty: "",
  bmdcRegNo: "", contactNo: "", reserveSerials: "", departmentId: "", unit: "",
  visitingTime: "", availableDays: "", outdoorFee: "0.00", indoorFee: "0.00",
  note: "", status: "active", photoBase64: "",
};

function toFormValues(d: DoctorRow): FormValues {
  return {
    fullName: d.fullName,
    designation: d.designation ?? "",
    degree: d.degree ?? "",
    institutionName: d.institutionName ?? "",
    specialty: d.specialtyName ?? "",
    bmdcRegNo: d.bmdcRegNo ?? "",
    contactNo: d.contactNo ?? "",
    reserveSerials: d.reserveSerials ?? "",
    departmentId: d.departmentId ?? "",
    unit: d.unit ?? "",
    visitingTime: d.visitingTime ?? "",
    availableDays: d.availableDays ?? "",
    outdoorFee: d.outdoorFee != null ? String(d.outdoorFee) : "0.00",
    indoorFee: d.indoorFee != null ? String(d.indoorFee) : "0.00",
    note: d.note ?? "",
    status: d.status,
    photoBase64: d.photoBase64 ?? "",
  };
}

/**
 * Admin > Doctors - per explicit user request: "in the admin module make a
 * option of Doctor can be create a doctor and edit and changes the fees,
 * and remove from the appointment new doctor option". Create and Edit share
 * one form (editingId set means Edit); the Appointment section's Doctors
 * list keeps browsing/Setups/Schedule but no longer offers "New Doctor" -
 * doctor management now lives here.
 */
export function AdminDoctorsPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<DoctorSearchFilters>({});
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const { data: departments } = useQuery({ queryKey: ["departments"], queryFn: listDepartments });

  const searchMutation = useMutation({
    mutationFn: (f: DoctorSearchFilters) => searchDoctors(f),
  });

  useEffect(() => {
    searchMutation.mutate({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function set<K extends keyof FormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  function setFilter<K extends keyof DoctorSearchFilters>(key: K, val: string) {
    setFilters((f) => ({ ...f, [key]: val || undefined }));
  }

  function startCreate() {
    setEditingId(null);
    setValues(EMPTY);
    setMessage(null);
    setShowForm(true);
  }

  function startEdit(doctor: DoctorRow) {
    setEditingId(doctor.id);
    setValues(toFormValues(doctor));
    setMessage(null);
    setShowForm(true);
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      editingId
        ? updateDoctor(editingId, values as unknown as Record<string, string>)
        : createDoctor(values as unknown as Record<string, string>),
    onSuccess: () => {
      setShowForm(false);
      setEditingId(null);
      setValues(EMPTY);
      setMessage(null);
      searchMutation.mutate(filters);
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
    },
    onError: (error) => setMessage({ tone: "error", text: describeApiError(error, "Couldn't save the doctor.") }),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!values.fullName.trim()) return setMessage({ tone: "error", text: "Name is required." });
    if (!values.departmentId) return setMessage({ tone: "error", text: "Department is required." });
    if (values.reserveSerials && !/^[\d\s,]+$/.test(values.reserveSerials)) {
      return setMessage({ tone: "error", text: 'Reserve Serials must be numbers separated by commas, e.g. "6,10,16".' });
    }
    saveMutation.mutate();
  }

  const columns = [
    { key: "id", header: "Id", render: (r: DoctorRow) => r.doctorNumber },
    { key: "name", header: "Name", render: (r: DoctorRow) => r.fullName },
    { key: "department", header: "Department", render: (r: DoctorRow) => r.departmentName ?? "" },
    { key: "designation", header: "Designation", render: (r: DoctorRow) => r.designation ?? "" },
    { key: "specialty", header: "Speciality", render: (r: DoctorRow) => r.specialtyName ?? "" },
    { key: "outdoorFee", header: "Outdoor Fee", render: (r: DoctorRow) => money(r.outdoorFee ?? 0) },
    { key: "indoorFee", header: "Indoor Fee", render: (r: DoctorRow) => money(r.indoorFee ?? 0) },
    { key: "status", header: "Status", render: (r: DoctorRow) => r.status },
    {
      key: "actions",
      header: "Actions",
      render: (r: DoctorRow) => (
        <button type="button" onClick={() => startEdit(r)} className="text-xs font-medium text-brand-600 hover:underline">
          Edit
        </button>
      ),
    },
  ];

  return (
    <div>
      <AdminTabs />
      <PageHeader
        title="Doctors"
        subtitle="Create doctors and edit their details, including fees"
        action={<Button onClick={showForm && !editingId ? () => setShowForm(false) : startCreate}>{showForm && !editingId ? "Cancel" : "New Doctor"}</Button>}
      />

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-500">{editingId ? "Edit Doctor" : "Doctor Information"}</h3>
              {editingId && (
                <Button type="button" variant="outline" size="sm" onClick={() => { setShowForm(false); setEditingId(null); }}>
                  Cancel
                </Button>
              )}
            </div>

            {message && (
              <p className={`mb-4 text-sm ${message.tone === "error" ? "text-red-600" : "text-green-600"}`}>{message.text}</p>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex justify-center">
                <PhotoCapture value={values.photoBase64 || null} onChange={(v) => set("photoBase64", v ?? "")} />
              </div>

              <div className="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <Label>Name <span className="text-red-500">*</span></Label>
                    <Input value={values.fullName} onChange={(e) => set("fullName", e.target.value)} required />
                  </div>
                  <div>
                    <Label>Designation</Label>
                    <Input value={values.designation} onChange={(e) => set("designation", e.target.value)} />
                  </div>
                  <div>
                    <Label>Degree</Label>
                    <Input value={values.degree} onChange={(e) => set("degree", e.target.value)} placeholder="e.g. MBBS, FCPS" />
                  </div>
                  <div>
                    <Label>Institution Name</Label>
                    <Input value={values.institutionName} onChange={(e) => set("institutionName", e.target.value)} placeholder="Where the degree was obtained" />
                  </div>
                  <div>
                    <Label>Specialization</Label>
                    <Input value={values.specialty} onChange={(e) => set("specialty", e.target.value)} placeholder="e.g. Cardiology" />
                  </div>
                  <div>
                    <Label>BMDC Reg No</Label>
                    <Input value={values.bmdcRegNo} onChange={(e) => set("bmdcRegNo", e.target.value)} />
                  </div>
                  <div>
                    <Label>Contact Number</Label>
                    <Input value={values.contactNo} onChange={(e) => set("contactNo", e.target.value)} />
                  </div>
                  <div>
                    <Label>Reserve Serials</Label>
                    <Input value={values.reserveSerials} onChange={(e) => set("reserveSerials", e.target.value)} placeholder='e.g. "6,10,16"' />
                    <p className="mt-1 text-xs text-slate-400">Comma-separated slot numbers blocked from booking (VIP/walk-in/referral).</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label>Department <span className="text-red-500">*</span></Label>
                    <Select value={values.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
                      <option value="">Select…</option>
                      {(departments ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </Select>
                  </div>
                  <div>
                    <Label>Unit</Label>
                    <Input value={values.unit} onChange={(e) => set("unit", e.target.value)} placeholder="Sub-division within department" />
                  </div>
                  <div>
                    <Label>Visiting Time</Label>
                    <Input value={values.visitingTime} onChange={(e) => set("visitingTime", e.target.value)} placeholder="e.g. 6:00 PM - 9:00 PM" />
                  </div>
                  <div>
                    <Label>Available Days</Label>
                    <Input value={values.availableDays} onChange={(e) => set("availableDays", e.target.value)} placeholder="e.g. Sat, Mon, Wed" />
                    <p className="mt-1 text-xs text-slate-400">Display only - set the real bookable schedule in Doctor Setup.</p>
                  </div>
                  <div>
                    <Label>Outdoor Fees</Label>
                    <Input type="number" min={0} step="0.01" value={values.outdoorFee} onChange={(e) => set("outdoorFee", e.target.value)} />
                  </div>
                  <div>
                    <Label>Indoor Fees</Label>
                    <Input type="number" min={0} step="0.01" value={values.indoorFee} onChange={(e) => set("indoorFee", e.target.value)} />
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Select value={values.status} onChange={(e) => set("status", e.target.value)}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Note</Label>
                    <Textarea value={values.note} onChange={(e) => set("note", e.target.value)} />
                  </div>
                </div>
              </div>

              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editingId ? "Save Changes" : "Save Doctor"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="mb-6">
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <Label>Name</Label>
            <Input onChange={(e) => setFilter("name", e.target.value)} />
          </div>
          <div>
            <Label>Dept.</Label>
            <Select onChange={(e) => setFilter("departmentId", e.target.value)}>
              <option value="">Any</option>
              {(departments ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Desig.</Label>
            <Input onChange={(e) => setFilter("designation", e.target.value)} />
          </div>
          <div>
            <Label>Speciality</Label>
            <Input onChange={(e) => setFilter("specialty", e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button onClick={() => searchMutation.mutate(filters)} disabled={searchMutation.isPending}>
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
          emptyDescription="Adjust the filters, or add a doctor with New Doctor above."
        />
      )}
    </div>
  );
}
