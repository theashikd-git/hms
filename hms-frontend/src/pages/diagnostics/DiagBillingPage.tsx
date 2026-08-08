// File: hms-frontend/src/pages/DiagBillingPage.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Trash2, Printer } from "lucide-react";
import { DiagInvoice } from "@/components/billing/DiagInvoice";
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
import {
  listDiagnosticTests, getActiveCashRegister, confirmDiagBill,
  type DiagnosticTestRow, type DiagBillRow,
} from "@/api/diagBilling";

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
  testId: string;
  testName: string;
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
 * Screen: Diagnostics Billing "Patient Info" - structural mirror of
 * OpdPage, the module's main billing entry screen. Same editable
 * Patient's Information form (Name, Father's/Spouse Name, Sex, Contact No,
 * Address, Marital Status), same Contact No auto-search/register-or-update
 * flow. The only real difference: line items come from the admin-managed
 * Test catalog (searched by name) instead of a doctor search, and the
 * confirmed bill shows "DIAG ID" instead of "OPD ID" - per user request
 * ("make a module of as same as opd, but there will be DIAG ID... there
 * will be no doctor name, there will be the test name").
 */
export function DiagBillingPage() {
  const [patientForm, setPatientForm] = useState<PatientInfoForm>(EMPTY_PATIENT_INFO);
  const [resolvedPatientId, setResolvedPatientId] = useState<string | null>(null);
  // Full record of a matched existing patient - see OpdPage's identical
  // comment; without this, Confirm Bill's update wipes DOB/age/religion/
  // upazila/district/etc. back to blank for anyone billed here before.
  const [matchedPatient, setMatchedPatient] = useState<PatientDetail | null>(null);
  const [contactSuggestions, setContactSuggestions] = useState<PatientSummary[]>([]);
  const [patientLoading, setPatientLoading] = useState(false);

  const [items, setItems] = useState<DraftItem[]>([]);
  const [discount, setDiscount] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashReceived, setCashReceived] = useState("0");

  const [testQuery, setTestQuery] = useState("");
  const [testSuggestions, setTestSuggestions] = useState<DiagnosticTestRow[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [confirmedBill, setConfirmedBill] = useState<DiagBillRow | null>(null);

  const { data: activeRegister, isLoading: loadingRegister } = useQuery({
    queryKey: ["diag-cash-register", "active"],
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
      // Age: live-calculated from DOB when on file, else the stored
      // Years/Months/Days - same convention as OpdPage/Appointment Booking.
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

  // Contact No auto-search - same pattern as OpdPage/Appointment Booking.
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

  const testSearchMutation = useMutation({
    mutationFn: (q: string) => listDiagnosticTests(q),
    onSuccess: (results) => setTestSuggestions(results),
  });

  useEffect(() => {
    if (testQuery.trim().length < 2) {
      setTestSuggestions([]);
      return;
    }
    const t = setTimeout(() => testSearchMutation.mutate(testQuery.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testQuery]);

  function addTestItem(test: DiagnosticTestRow) {
    setItems((rows) => [
      ...rows,
      { key: crypto.randomUUID(), testId: test.id, testName: test.name, unitPrice: test.price },
    ]);
    setTestQuery("");
    setTestSuggestions([]);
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
      // Base the update on the matched patient's full existing record - see
      // OpdPage's identical comment for why (prevents wiping DOB/age/etc.).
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
      return confirmDiagBill({
        patientId,
        items: items.map((i) => ({ testId: i.testId, description: i.testName, unitPrice: i.unitPrice, quantity: 1 })),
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
    if (items.length === 0) return setError("Select at least one test.");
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
        <Link to="/diagnostics/open-register" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">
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
            <p className="text-lg font-semibold">DIAG ID: {confirmedBill.diagId}</p>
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

        {/* Printable invoice - full A4 page, matching OPD's format (see DiagInvoice/InvoiceSheet). */}
        <DiagInvoice bill={confirmedBill} />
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
              <Label>Select Test</Label>
              <Input value={testQuery} onChange={(e) => setTestQuery(e.target.value)} placeholder="Search test by name" />
              {testSearchMutation.isPending && <p className="text-xs text-slate-400">Searching…</p>}
              {testSuggestions.length > 0 && (
                <div className="space-y-1 rounded-lg border border-slate-200 p-2 dark:border-slate-800">
                  {testSuggestions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => addTestItem(t)}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span>{t.name}</span>
                      <span className="text-slate-400">{money(t.price)}</span>
                    </button>
                  ))}
                </div>
              )}

              {items.length === 0 ? (
                <p className="text-sm text-slate-400">No test selected yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">Test</th>
                        <th className="px-3 py-2 font-medium">Amount</th>
                        <th className="px-3 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((it) => (
                        <tr key={it.key}>
                          <td className="px-3 py-2">{it.testName}</td>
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
