// File: hms-frontend/src/pages/RegistrationPage.tsx
import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { PhotoCapture } from "@/components/patient/PhotoCapture";
import { PrintCard } from "@/components/shared/PrintCard";
import { calculateAge } from "@/lib/age";
import { describeApiError } from "@/lib/errors";
import {
  EMPTY_PATIENT_FORM,
  getPatient,
  registerPatient,
  searchPatients,
  updatePatient,
  type PatientFormValues,
} from "@/api/patients";

const GENDER_OPTIONS = ["Male", "Female", "Other"];
const RELIGION_OPTIONS = ["Islam", "Hinduism", "Christianity", "Buddhism", "Other"];
const MARITAL_OPTIONS = ["Single", "Married", "Widowed", "Divorced"];
const BLOOD_GROUP_OPTIONS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const CARD_TYPE_OPTIONS = [{ value: "regular", label: "Regular" }, { value: "vip", label: "VIP" }];
const CARD_STATUS_OPTIONS = [{ value: "not_issued", label: "Not Issued" }, { value: "issued", label: "Issued" }];

/** Screen 1: New Patient Registration. Also handles edit mode via ?id=<patientId>. */
export function RegistrationPage() {
  const [params] = useSearchParams();
  const queryClient = useQueryClient();

  const [patientId, setPatientId] = useState<string | null>(params.get("id"));
  const [values, setValues] = useState<PatientFormValues>(EMPTY_PATIENT_FORM);
  const [loadIdInput, setLoadIdInput] = useState("");
  const [showLoadField, setShowLoadField] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const { data: loadedPatient } = useQuery({
    queryKey: ["patients", patientId],
    queryFn: () => getPatient(patientId!),
    enabled: !!patientId,
  });

  useEffect(() => {
    if (loadedPatient) {
      const { id: _id, patientNumber: _pn, ...formFields } = loadedPatient;
      setValues((v) => ({ ...v, ...formFields }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedPatient]);

  const age = calculateAge(values.dateOfBirth);

  function set<K extends keyof PatientFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  const saveMutation = useMutation({
    mutationFn: () => (patientId ? updatePatient(patientId, values) : registerPatient(values)),
    onSuccess: (result) => {
      setMessage({ tone: "success", text: `Saved. UH ID: ${result.patientNumber}` });
      setPatientId(result.id);
      queryClient.invalidateQueries({ queryKey: ["patients"] });
    },
    onError: (error) => {
      setMessage({ tone: "error", text: describeApiError(error, "Couldn't save.") });
    },
  });

  async function loadByUhId() {
    setMessage(null);
    try {
      const results = await searchPatients({ patientNumber: loadIdInput });
      if (results.length === 0) {
        setMessage({ tone: "error", text: "No patient found with that UH ID." });
        return;
      }
      setPatientId(results[0].id);
      setShowLoadField(false);
    } catch (error) {
      setMessage({ tone: "error", text: describeApiError(error, "Couldn't look up that UH ID.") });
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!values.fullName || !values.fatherSpouseName || !values.mobile || !values.postOffice ||
        !values.contactPersonName || !values.contactPersonPhone) {
      setMessage({ tone: "error", text: "Please fill in all required fields (marked *)." });
      return;
    }
    saveMutation.mutate();
  }

  function handleReset() {
    setValues(EMPTY_PATIENT_FORM);
    setPatientId(null);
    setMessage(null);
  }

  function handlePrintCard() {
    window.print();
  }

  return (
    <div>
      {/* In-module tabs, matching the reference navbar's "New Patient | Search Patient" - Home/Logout already live in the global header. */}
      <div className="mb-6 flex items-center gap-2 print:hidden">
        <span className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white">New Patient</span>
        <Link to="/patients/search" className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
          Search Patient
        </Link>
      </div>

      <h2 className="mb-4 text-2xl font-semibold print:hidden">New Patient Registration</h2>

      {message && (
        <p className={`mb-4 text-sm print:hidden ${message.tone === "error" ? "text-red-600" : "text-green-600"}`}>
          {message.text}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 print:hidden">
        {/* Section 1: Patient's Information */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-500">Patient's Information</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <Label>Name *</Label>
                <Input value={values.fullName} onChange={(e) => set("fullName", e.target.value)} required />
              </div>
              <div>
                <Label>Sex</Label>
                <Select value={values.gender} onChange={(e) => set("gender", e.target.value)}>
                  <option value="">Select…</option>
                  {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </Select>
              </div>

              <div>
                <Label>DOB</Label>
                <Input type="date" value={values.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} />
              </div>
              <div>
                <Label>Age (Year)</Label>
                <Input
                  type="number" min={0}
                  value={age ? String(age.years) : values.ageYears}
                  disabled={!!age}
                  onChange={(e) => set("ageYears", e.target.value)}
                />
              </div>
              <div>
                <Label>Month</Label>
                <Input
                  type="number" min={0} max={11}
                  value={age ? String(age.months) : values.ageMonths}
                  disabled={!!age}
                  onChange={(e) => set("ageMonths", e.target.value)}
                />
              </div>
              <div>
                <Label>Day</Label>
                <Input
                  type="number" min={0} max={30}
                  value={age ? String(age.days) : values.ageDays}
                  disabled={!!age}
                  onChange={(e) => set("ageDays", e.target.value)}
                />
              </div>

              <div>
                <Label>Father's/Spouse Name *</Label>
                <Input value={values.fatherSpouseName} onChange={(e) => set("fatherSpouseName", e.target.value)} required />
              </div>
              <div>
                <Label>Mother's Name</Label>
                <Input value={values.motherName} onChange={(e) => set("motherName", e.target.value)} />
              </div>
              <div>
                <Label>Religion</Label>
                <Select value={values.religion} onChange={(e) => set("religion", e.target.value)}>
                  <option value="">Select…</option>
                  {RELIGION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </Select>
              </div>

              <div>
                <Label>Contact No *</Label>
                <Input value={values.mobile} onChange={(e) => set("mobile", e.target.value)} required />
              </div>
              <div>
                <Label>Marital Status</Label>
                <Select value={values.maritalStatus} onChange={(e) => set("maritalStatus", e.target.value)}>
                  <option value="">Select…</option>
                  {MARITAL_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                </Select>
              </div>
              <div>
                <Label>NID</Label>
                <Input value={values.nationalId} onChange={(e) => set("nationalId", e.target.value)} />
              </div>

              <div>
                <Label>Occupation</Label>
                <Input value={values.occupation} onChange={(e) => set("occupation", e.target.value)} />
              </div>
              <div>
                <Label>Blood Group</Label>
                <Select value={values.bloodGroup} onChange={(e) => set("bloodGroup", e.target.value)}>
                  <option value="">Select…</option>
                  {BLOOD_GROUP_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                </Select>
              </div>
              <div>
                <Label>Card Type</Label>
                <Select value={values.cardType} onChange={(e) => set("cardType", e.target.value)}>
                  {CARD_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              </div>

              <div>
                <Label>Issue Date</Label>
                <Input type="date" value={values.cardIssueDate} onChange={(e) => set("cardIssueDate", e.target.value)} />
              </div>
              <div>
                <Label>Card Status</Label>
                <Select value={values.cardStatus} onChange={(e) => set("cardStatus", e.target.value)}>
                  {CARD_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={values.email} onChange={(e) => set("email", e.target.value)} />
              </div>

              <div>
                <Label>Address</Label>
                <Input value={values.address} onChange={(e) => set("address", e.target.value)} />
              </div>
              <div>
                <Label>Reference</Label>
                <Input value={values.referredBy} onChange={(e) => set("referredBy", e.target.value)} placeholder="Who referred this patient" />
              </div>
              <div>
                <Label>Photo</Label>
                <PhotoCapture value={values.photoBase64 || null} onChange={(v) => set("photoBase64", v ?? "")} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Address */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-500">Address</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label>House No</Label>
                <Input value={values.houseNo} onChange={(e) => set("houseNo", e.target.value)} />
              </div>
              <div>
                <Label>Road/Lane No</Label>
                <Input value={values.roadNo} onChange={(e) => set("roadNo", e.target.value)} />
              </div>
              <div>
                <Label>Area</Label>
                <Input value={values.area} onChange={(e) => set("area", e.target.value)} />
              </div>
              <div>
                <Label>P.O. *</Label>
                <Input value={values.postOffice} onChange={(e) => set("postOffice", e.target.value)} required />
              </div>
              <div>
                <Label>P.S.</Label>
                <Input value={values.policeStation} onChange={(e) => set("policeStation", e.target.value)} />
              </div>
              <div>
                <Label>Upazila</Label>
                <Input value={values.upazila} onChange={(e) => set("upazila", e.target.value)} />
              </div>
              <div>
                <Label>District</Label>
                <Input value={values.district} onChange={(e) => set("district", e.target.value)} />
              </div>
              <div>
                <Label>Country</Label>
                <Input value={values.country} onChange={(e) => set("country", e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Contact Person */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-500">Contact Person</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label>Name *</Label>
                <Input value={values.contactPersonName} onChange={(e) => set("contactPersonName", e.target.value)} required />
              </div>
              <div>
                <Label>Relation</Label>
                <Input value={values.contactPersonRelation} onChange={(e) => set("contactPersonRelation", e.target.value)} />
              </div>
              <div>
                <Label>Address</Label>
                <Input value={values.contactPersonAddress} onChange={(e) => set("contactPersonAddress", e.target.value)} />
              </div>
              <div>
                <Label>Contact No *</Label>
                <Input value={values.contactPersonPhone} onChange={(e) => set("contactPersonPhone", e.target.value)} required />
              </div>
            </div>
          </CardContent>
        </Card>

        {showLoadField && (
          <Card>
            <CardContent className="flex items-end gap-2 p-4">
              <div className="flex-1">
                <Label>UH ID to edit</Label>
                <Input value={loadIdInput} onChange={(e) => setLoadIdInput(e.target.value)} placeholder="e.g. 2" />
              </div>
              <Button type="button" variant="outline" onClick={loadByUhId}>Load</Button>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving…" : "Submit"}
          </Button>
          <Button type="button" variant="outline" className="border-red-300 text-red-600 hover:bg-red-50" onClick={handleReset}>
            Reset
          </Button>
          <Button type="button" variant="outline" className="border-teal-300 text-teal-600 hover:bg-teal-50" onClick={handlePrintCard}>
            Print Card
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-orange-300 text-orange-600 hover:bg-orange-50"
            onClick={() => setShowLoadField((s) => !s)}
          >
            Edit Registration
          </Button>
        </div>
      </form>

      {/* Printable ID card - the standard patient-info slip (see PrintCard). */}
      <PrintCard>
        {values.photoBase64 && <img src={values.photoBase64} alt="" className="mb-2 h-24 w-24 object-cover" />}
        <p className="font-semibold">{values.fullName}</p>
        <p>UH ID: {loadedPatient?.patientNumber ?? ""}</p>
        <p>DOB: {values.dateOfBirth || ""}</p>
        <p>Blood Group: {values.bloodGroup || ""}</p>
        <p>Contact: {values.mobile}</p>
      </PrintCard>
    </div>
  );
}