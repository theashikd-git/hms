// File: hms-frontend/src/pages/OpdPage.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Trash2, Printer } from "lucide-react";
import { OpdInvoice } from "@/components/billing/OpdInvoice";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/shared/EmptyState";
import { describeApiError } from "@/lib/errors";
import { money } from "@/lib/money";
import { calculateAge } from "@/lib/age";
import {
  EMPTY_PATIENT_FORM, getPatient, registerPatient, searchPatientsByContact, updatePatient,
  type PatientDetail, type PatientFormValues, type PatientSummary,
} from "@/api/patients";
import { searchDoctors, type DoctorRow } from "@/api/appointments";
import { getActiveCashRegister, confirmOpdBill, type OpdBillRow } from "@/api/opdBilling";

const GENDER_OPTIONS = ["Male", "Female", "Other"];
const MARITAL_OPTIONS = ["Single", "Married", "Widowed", "Divorced"];
const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "mobile_banking", label: "Mobile Banking" },
  { value: "cheque", label: "Cheque" },
];

interface DraftItem {
  key: string;
  doctorId: string;
  doctorName: string;
  unitPrice: number;
}

interface PatientInfoForm {
  contact: string;
  fullName: string;
  fatherSpouseName: string;
  gender: string;
  address: string;
  maritalStatus: string;
  ageYears: string;
  ageMonths: string;
  ageDays: string;
}

const EMPTY_PATIENT_INFO: PatientInfoForm = {
  contact: "", fullName: "", fatherSpouseName: "", gender: "", address: "", maritalStatus: "",
  ageYears: "", ageMonths: "", ageDays: "",
};

/**
 * Screen: OPD Billing "Patient Info" - the module's main billing entry
 * screen. Patient's Information is an editable form (Name, Father's/Spouse
 * Name, Sex, Contact No, Address, Marital Status - all required except
 * Marital Status), auto-filled by a Contact No search for a repeat patient
 * (same pattern as Appointment Booking's Contact field) but always
 * editable/correctable before confirming - on Confirm Bill the patient
 * record is updated (if matched) or newly registered (if not), then the
 * bill is booked against that patient id. Services are doctor-only (this
 * module is OPD-only, so there's no Outdoor/Indoor fee choice - always the
 * doctor's outdoor fee) and there's no marketer field, per the simplified
 * OPD-only spec.
 */
export function OpdPage() {
  const [patientForm, setPatientForm] = useState<PatientInfoForm>(EMPTY_PATIENT_INFO);
  const [resolvedPatientId, setResolvedPatientId] = useState<string | null>(null);
  // Full record of a matched existing patient - kept around so Confirm Bill
  // can send a complete update (this record's other fields, like DOB/age/
  // religion/upazila/district, plus the edits made here) instead of a
  // payload built from EMPTY_PATIENT_FORM, which would silently blank out
  // everything on file that this screen doesn't ask for (see the "Age" bug
  // this caused on the printed invoice).
  const [matchedPatient, setMatchedPatient] = useState<PatientDetail | null>(null);
  const [contactSuggestions, setContactSuggestions] = useState<PatientSummary[]>([]);
  const [patientLoading, setPatientLoading] = useState(false);

  const [items, setItems] = useState<DraftItem[]>([]);
  const [discount, setDiscount] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashReceived, setCashReceived] = useState("0");

  const [doctorQuery, setDoctorQuery] = useState("");
  const [doctorSuggestions, setDoctorSuggestions] = useState<DoctorRow[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [confirmedBill, setConfirmedBill] = useState<OpdBillRow | null>(null);

  const { data: activeRegister, isLoading: loadingRegister } = useQuery({
    queryKey: ["cash-register", "active"],
    queryFn: getActiveCashRegister,
  });

  function setField<K extends keyof PatientInfoForm>(key: K, val: string) {
    setPatientForm((f) => ({ ...f, [key]: val }));
  }

  async function applyMatch(patientId: string) {
    setPatientLoading(true);
    try {
      const detail = await getPatient(patientId);
      setResolvedPatientId(detail.id);
      setMatchedPatient(detail);
      // Age: if the patient has a DOB on file, show the live-calculated age
      // (never a stale stored value); otherwise fall back to whatever
      // Years/Months/Days was captured directly - same convention as
      // Appointment Booking's patientFieldsFrom().
      const age = detail.dateOfBirth ? calculateAge(detail.dateOfBirth) : null;
      setPatientForm({
        contact: detail.mobile || "",
        fullName: detail.fullName,
        fatherSpouseName: detail.fatherSpouseName || "",
        gender: detail.gender || "",
        address: detail.address || "",
        maritalStatus: detail.maritalStatus || "",
        ageYears: age ? String(age.years) : (detail.ageYears || ""),
        ageMonths: age ? String(age.months) : (detail.ageMonths || ""),
        ageDays: age ? String(age.days) : (detail.ageDays || ""),
      });
      setContactSuggestions([]);
      setError(null);
    } catch (err) {
      setError(describeApiError(err, "Couldn't load this patient's details."));
    } finally {
      setPatientLoading(false);
    }
  }

  // Contact No auto-search: on a pause while typing, look up an existing
  // patient by this number so staff don't re-type details for a repeat
  // visit - same pattern as Appointment Booking's Contact field. Only runs
  // while nothing is already resolved.
  const contactSearchMutation = useMutation({
    mutationFn: (contact: string) => searchPatientsByContact(contact),
    onSuccess: (results) => {
      if (results.length === 1) {
        applyMatch(results[0].id);
      } else {
        setContactSuggestions(results);
      }
    },
  });

  useEffect(() => {
    if (resolvedPatientId) return;
    const contact = patientForm.contact.trim();
    if (contact.length < 5) {
      setContactSuggestions([]);
      return;
    }
    const t = setTimeout(() => contactSearchMutation.mutate(contact), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientForm.contact, resolvedPatientId]);

  // Editing Contact No after a match unlinks it (it might now refer to a
  // different patient) - editing the other fields is just a correction to
  // save on confirm, and doesn't unlink.
  function setContact(val: string) {
    setPatientForm((f) => ({ ...f, contact: val }));
    if (resolvedPatientId) {
      setResolvedPatientId(null);
      setMatchedPatient(null);
      setContactSuggestions([]);
    }
  }

  function clearPatient() {
    setPatientForm(EMPTY_PATIENT_INFO);
    setResolvedPatientId(null);
    setMatchedPatient(null);
    setContactSuggestions([]);
  }

  const doctorSearchMutation = useMutation({
    mutationFn: (q: string) => searchDoctors({ name: q }),
    onSuccess: (results) => { setDoctorSuggestions(results); setError(null); },
    // Previously silent on failure (e.g. a permission gap, or any network
    // error) - the doctor list just stayed empty with no explanation, which
    // looked exactly like "no such doctor" even when the real cause was
    // something else entirely.
    onError: (err) => setError(describeApiError(err, "Couldn't search doctors.")),
  });

  useEffect(() => {
    if (doctorQuery.trim().length < 2) {
      setDoctorSuggestions([]);
      return;
    }
    const t = setTimeout(() => doctorSearchMutation.mutate(doctorQuery.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorQuery]);

  function addDoctorItem(doctor: DoctorRow) {
    setItems((rows) => [
      ...rows,
      { key: crypto.randomUUID(), doctorId: doctor.id, doctorName: doctor.fullName, unitPrice: doctor.outdoorFee ?? 0 },
    ]);
    setDoctorQuery("");
    setDoctorSuggestions([]);
  }

  function removeItem(key: string) {
    setItems((rows) => rows.filter((r) => r.key !== key));
  }

  const subTotal = items.reduce((sum, i) => sum + i.unitPrice, 0);
  const discountNum = Number(discount) || 0;
  const netPayable = Math.max(0, subTotal - discountNum);
  const cashReceivedNum = Number(cashReceived) || 0;
  const changeAmount = cashReceivedNum - netPayable;

  const confirmMutation = useMutation({
    mutationFn: async () => {
      // Base the update on the matched patient's full existing record (not
      // EMPTY_PATIENT_FORM) so fields this screen doesn't touch - DOB, age,
      // religion, email, national ID, upazila/district, emergency contact,
      // etc. - survive the round trip instead of being overwritten with
      // blanks. A brand-new patient has nothing on file yet, so
      // EMPTY_PATIENT_FORM is the right baseline there.
      const patientPayload: PatientFormValues = {
        ...(matchedPatient ?? EMPTY_PATIENT_FORM),
        fullName: patientForm.fullName,
        fatherSpouseName: patientForm.fatherSpouseName,
        mobile: patientForm.contact,
        gender: patientForm.gender,
        address: patientForm.address,
        maritalStatus: patientForm.maritalStatus,
        ageYears: patientForm.ageYears,
        ageMonths: patientForm.ageMonths,
        ageDays: patientForm.ageDays,
      };
      let patientId = resolvedPatientId;
      if (patientId) {
        await updatePatient(patientId, patientPayload);
      } else {
        const created = await registerPatient(patientPayload);
        patientId = created.id;
      }
      return confirmOpdBill({
        patientId,
        items: items.map((i) => ({ doctorId: i.doctorId, description: i.doctorName, unitPrice: i.unitPrice, quantity: 1 })),
        discount: discountNum,
        paymentMethod,
        cashReceived: cashReceivedNum,
      });
    },
    onSuccess: (bill) => {
      setError(null);
      setConfirmedBill(bill);
    },
    onError: (err) => setError(describeApiError(err, "Couldn't confirm this bill.")),
  });

  function startNewBill() {
    setConfirmedBill(null);
    clearPatient();
    setItems([]);
    setDiscount("0");
    setPaymentMethod("cash");
    setCashReceived("0");
  }

  function handleConfirm() {
    setError(null);
    if (!patientForm.fullName.trim()) return setError("Name is required.");
    if (!patientForm.fatherSpouseName.trim()) return setError("Father's/Spouse Name is required.");
    if (!patientForm.gender) return setError("Sex is required.");
    if (!/^\d{11}$/.test(patientForm.contact.trim())) return setError("Contact No must be exactly 11 digits.");
    if (!patientForm.address.trim()) return setError("Address is required.");
    if (items.length === 0) return setError("Select at least one doctor.");
    if (cashReceivedNum < netPayable) return setError("Cash received is less than the net payable amount.");
    confirmMutation.mutate();
  }

  if (loadingRegister) return <p className="text-sm text-slate-400">Loading…</p>;

  if (!activeRegister) {
    return (
      <div>
        <h2 className="mb-4 text-2xl font-semibold">Patient Info</h2>
        <EmptyState
          title="Open your cash register first"
          description="Billing requires an open cash register for your shift."
        />
        <Link to="/opd/open-register" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">
          Go to Open Cash Register
        </Link>
      </div>
    );
  }

  if (confirmedBill) {
    return (
      <div>
        <div className="print:hidden mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Bill Confirmed</h2>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button onClick={startNewBill}>New Bill</Button>
          </div>
        </div>
        <Card className="max-w-lg print:hidden">
          <CardContent className="space-y-3 p-5 text-sm">
            <p className="text-lg font-semibold">OPD ID: {confirmedBill.billNo}</p>
            <p>Patient: {confirmedBill.patientName} ({confirmedBill.patientNumber})</p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {confirmedBill.items.map((it) => (
                <div key={it.id} className="flex justify-between py-1.5">
                  <span>{it.description}</span>
                  <span>{money(it.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1 border-t border-slate-200 pt-2 dark:border-slate-800">
              <div className="flex justify-between"><span className="text-slate-500">Sub Total</span><span>{money(confirmedBill.subTotal)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Discount</span><span>{money(confirmedBill.discount)}</span></div>
              <div className="flex justify-between font-semibold"><span>Net Payable</span><span>{money(confirmedBill.netPayable)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Cash Received</span><span>{money(confirmedBill.cashReceived)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Change</span><span>{money(confirmedBill.changeAmount)}</span></div>
            </div>
            {confirmedBill.billedByName && (
              <p className="border-t border-slate-200 pt-2 text-slate-500 dark:border-slate-800">Billed by: {confirmedBill.billedByName}</p>
            )}
          </CardContent>
        </Card>

        {/* Printable invoice - full A4 page (see OpdInvoice/InvoiceSheet), per explicit user request. */}
        <OpdInvoice bill={confirmedBill} />
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-4 text-2xl font-semibold">Patient Info</h2>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <Label className="mb-0">Patient's Information</Label>
                {resolvedPatientId && (
                  <Button type="button" variant="outline" size="sm" onClick={clearPatient}>Change</Button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Name <span className="text-red-500">*</span></Label>
                  <Input value={patientForm.fullName} onChange={(e) => setField("fullName", e.target.value)} />
                </div>
                <div>
                  <Label>Contact No <span className="text-red-500">*</span></Label>
                  <Input
                    value={patientForm.contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="11-digit number"
                    inputMode="numeric"
                    maxLength={11}
                  />
                  {(contactSearchMutation.isPending || patientLoading) && <p className="mt-1 text-xs text-slate-400">Searching…</p>}
                  {contactSuggestions.length > 0 && (
                    <div className="mt-1 space-y-1 rounded-lg border border-slate-200 p-2 dark:border-slate-800">
                      {contactSuggestions.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyMatch(p.id)}
                          className="block w-full rounded-lg px-2 py-1 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          {p.fullName} - HID {p.patientNumber} {p.mobile ? `- ${p.mobile}` : ""}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <Label>Father's/Spouse Name <span className="text-red-500">*</span></Label>
                  <Input value={patientForm.fatherSpouseName} onChange={(e) => setField("fatherSpouseName", e.target.value)} />
                </div>
                <div>
                  <Label>Sex <span className="text-red-500">*</span></Label>
                  <Select value={patientForm.gender} onChange={(e) => setField("gender", e.target.value)}>
                    <option value="">Select…</option>
                    {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Address <span className="text-red-500">*</span></Label>
                  <Input value={patientForm.address} onChange={(e) => setField("address", e.target.value)} />
                </div>
                <div>
                  <Label>Marital Status</Label>
                  <Select value={patientForm.maritalStatus} onChange={(e) => setField("maritalStatus", e.target.value)}>
                    <option value="">Select…</option>
                    {MARITAL_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Age</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <Input type="number" min={0} placeholder="Years" value={patientForm.ageYears} onChange={(e) => setField("ageYears", e.target.value)} />
                    <Input type="number" min={0} placeholder="Months" value={patientForm.ageMonths} onChange={(e) => setField("ageMonths", e.target.value)} />
                    <Input type="number" min={0} placeholder="Days" value={patientForm.ageDays} onChange={(e) => setField("ageDays", e.target.value)} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-5">
              <Label>Select Doctor</Label>
              <Input value={doctorQuery} onChange={(e) => setDoctorQuery(e.target.value)} placeholder="Search doctor by name" />
              {doctorSearchMutation.isPending && <p className="text-xs text-slate-400">Searching…</p>}
              {doctorSuggestions.length > 0 && (
                <div className="space-y-1 rounded-lg border border-slate-200 p-2 dark:border-slate-800">
                  {doctorSuggestions.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => addDoctorItem(d)}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span>{d.fullName}{d.departmentName ? ` (${d.departmentName})` : ""}</span>
                      <span className="text-slate-400">{money(d.outdoorFee)}</span>
                    </button>
                  ))}
                </div>
              )}

              {items.length === 0 ? (
                <p className="text-sm text-slate-400">No doctor selected yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">Doctor</th>
                        <th className="px-3 py-2 font-medium">Amount</th>
                        <th className="px-3 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((it) => (
                        <tr key={it.key}>
                          <td className="px-3 py-2">{it.doctorName}</td>
                          <td className="px-3 py-2">{money(it.unitPrice)}</td>
                          <td className="px-3 py-2">
                            <button type="button" onClick={() => removeItem(it.key)} className="text-red-400 hover:text-red-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardContent className="space-y-4 p-5">
            <Label>Billing</Label>

            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Sub Total</dt><dd>{money(subTotal)}</dd></div>
            </dl>
            <div>
              <Label>Discount</Label>
              <Input type="number" min={0} max={subTotal} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <div className="flex justify-between text-sm font-semibold">
              <span>Net Payable</span><span>{money(netPayable)}</span>
            </div>

            <div>
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </Select>
            </div>
            <div>
              <Label>Cash Received</Label>
              <Input type="number" min={0} step="0.01" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Change</span>
              <span>{money(Math.max(0, changeAmount))}</span>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button className="w-full" onClick={handleConfirm} disabled={confirmMutation.isPending}>
              {confirmMutation.isPending ? "Confirming…" : "Confirm Bill"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
