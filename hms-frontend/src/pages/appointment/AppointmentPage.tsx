// File: hms-frontend/src/pages/AppointmentPage.tsx
import { useEffect, useState, type MouseEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Printer, Trash2, X } from "lucide-react";
import { AppointmentTabs } from "@/components/shared/AppointmentTabs";
import { PrintCard } from "@/components/shared/PrintCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { describeApiError } from "@/lib/errors";
import { todayIso } from "@/lib/date";
import { calculateAge } from "@/lib/age";
import {
  bookAppointment,
  cancelAppointment,
  getAppointmentPatientInfo,
  getDailySummary,
  listDepartments,
  searchDoctors,
  setAppointmentStatus,
  type DailySlotRow,
} from "@/api/appointments";
import {
  EMPTY_PATIENT_FORM,
  getPatient,
  registerPatient,
  searchPatientsByContact,
  updatePatient,
  type PatientDetail,
  type PatientFormValues,
  type PatientSummary,
} from "@/api/patients";

const GENDER_OPTIONS = ["Male", "Female", "Other"];
// Trimmed to just these two - "Confirmed" now IS the status value that
// replaces the old separate boolean confirm toggle (Daily Summary's old
// Yes/No "Confirmation" column). Cancelling still works via the card's
// trash icon, which sets status="cancelled" directly - that's a distinct
// action from this dropdown, not one of its choices.
const STATUS_OPTIONS = [
  { value: "booked", label: "Booked" },
  { value: "confirmed", label: "Confirmed" },
];

interface BookingFormValues {
  appointmentIdLookup: string;
  contact: string;
  patientName: string;
  fatherSpouseName: string;
  gender: string;
  ageYears: string;
  ageMonths: string;
  ageDays: string;
  email: string;
  address: string;
  nationalId: string;
  referredBy: string;
  status: string;
}

const EMPTY_BOOKING_FORM: BookingFormValues = {
  appointmentIdLookup: "", contact: "", patientName: "", fatherSpouseName: "",
  gender: "", ageYears: "", ageMonths: "", ageDays: "", email: "", address: "",
  nationalId: "", referredBy: "", status: "booked",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function slotStatusLabel(s: DailySlotRow): string {
  if (s.reserved) return "Reserved";
  if (!s.appointmentId) return "";
  return s.status ? s.status[0].toUpperCase() + s.status.slice(1) : "Booked";
}

function cardClasses(s: DailySlotRow): string {
  if (s.reserved) {
    return "cursor-not-allowed border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800";
  }
  if (s.appointmentId) {
    // Booked - light red/pink, regardless of confirmation state.
    return "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/20";
  }
  return "border-slate-300 bg-white hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900";
}

/**
 * Maps a fetched patient record onto the booking form. Contact is only
 * overwritten for a deliberate lookup (Appointment ID fetch, or opening an
 * already-booked card) - when the match instead came from the Contact
 * field's own auto-search, overwriting it would stomp whatever the staff
 * typed (which might be a guardian's number, not the patient's own).
 *
 * Age: if the patient record has a DOB on file, age is calculated live from
 * it (never copied as a stale stored value) - only when there's no DOB
 * (age was entered manually at registration) do the stored ageYears/Months/
 * Days fields get copied directly. DOB stays the source of truth everywhere
 * age is shown - see lib/age.ts.
 */
function patientFieldsFrom(info: PatientDetail, overwriteContact: boolean): Partial<BookingFormValues> {
  const age = info.dateOfBirth ? calculateAge(info.dateOfBirth) : null;
  const fields: Partial<BookingFormValues> = {
    patientName: info.fullName,
    fatherSpouseName: info.fatherSpouseName ?? "",
    gender: info.gender ?? "",
    ageYears: age ? String(age.years) : (info.ageYears || ""),
    ageMonths: age ? String(age.months) : (info.ageMonths || ""),
    ageDays: age ? String(age.days) : (info.ageDays || ""),
    email: info.email ?? "",
    address: info.address ?? "",
    nationalId: info.nationalId ?? "",
    referredBy: info.referredBy ?? "",
  };
  if (overwriteContact) fields.contact = info.mobile ?? "";
  return fields;
}

/** Screen 4: Book Appointment - Date -> Dept/Speciality/Doctor -> card grid of every generated slot, click/pencil to book or edit. */
export function AppointmentPage() {
  const queryClient = useQueryClient();

  const [date, setDate] = useState(todayIso());
  const [onlyAvailableDoctors, setOnlyAvailableDoctors] = useState(false);
  const [departmentId, setDepartmentId] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [doctorId, setDoctorId] = useState("");

  const [activeSlot, setActiveSlot] = useState<DailySlotRow | null>(null);
  const [bookingForm, setBookingForm] = useState<BookingFormValues>(EMPTY_BOOKING_FORM);
  const [resolvedPatientId, setResolvedPatientId] = useState<string | null>(null);
  // "fetch" = deliberate lookup (Appointment ID fetch, or an already-booked
  // card) - editing Contact afterward shouldn't unlink it.
  // "contact-search" = inferred from the Contact field itself - editing
  // Contact further invalidates that inference, so it does unlink.
  const [matchSource, setMatchSource] = useState<"fetch" | "contact-search" | null>(null);
  const [contactSuggestions, setContactSuggestions] = useState<PatientSummary[]>([]);
  const [modalError, setModalError] = useState<string | null>(null);
  const [printSlot, setPrintSlot] = useState<DailySlotRow | null>(null);

  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const { data: departments } = useQuery({ queryKey: ["departments"], queryFn: listDepartments });

  const { data: doctors } = useQuery({
    queryKey: ["doctors", departmentId, specialty, onlyAvailableDoctors, date],
    queryFn: () => searchDoctors({
      departmentId: departmentId || undefined,
      specialty: specialty || undefined,
      availableOn: onlyAvailableDoctors ? date : undefined,
    }),
  });
  const selectedDoctor = (doctors ?? []).find((d) => d.id === doctorId);

  const {
    data: daySlots, isLoading: slotsLoading, isError: slotsError, error: slotsErrorObj,
  } = useQuery({
    queryKey: ["daily-summary", doctorId, date],
    queryFn: () => getDailySummary(doctorId, date),
    enabled: !!doctorId && !!date,
  });

  const summaryQueryKey = ["daily-summary", doctorId, date];

  // Auto-loads the full patient record when opening an already-booked card,
  // so Edit doesn't require a separate manual Fetch for the common case.
  // Looked up by the card's own app_id (already known from the daily
  // summary), not the internal appointment UUID.
  useEffect(() => {
    if (!activeSlot?.appointmentId || activeSlot.appId == null) return;
    const appId = activeSlot.appId;
    getAppointmentPatientInfo(appId)
      .then((info) => {
        setResolvedPatientId(info.id);
        setMatchSource("fetch");
        setBookingForm((f) => ({ ...f, ...patientFieldsFrom(info, true) }));
      })
      .catch((error) => setModalError(describeApiError(error, "Couldn't load this appointment's patient info.")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSlot?.appointmentId]);

  useEffect(() => {
    if (!printSlot) return;
    const t = setTimeout(() => window.print(), 60);
    return () => clearTimeout(t);
  }, [printSlot]);

  const contactSearchMutation = useMutation({
    mutationFn: (contact: string) => searchPatientsByContact(contact),
    onSuccess: (results) => {
      if (results.length === 1) {
        applyContactMatch(results[0].id);
      } else {
        setContactSuggestions(results);
      }
    },
  });

  // Contact field auto-search: on a pause while typing (500ms), search by
  // the patient's own mobile OR a guardian's contact number. Only runs for a
  // brand-new booking, and only while nothing is already resolved (once
  // matched, editing Contact further re-triggers this via setContact below).
  useEffect(() => {
    if (!activeSlot || activeSlot.appointmentId) return;
    if (resolvedPatientId) return;
    const contact = bookingForm.contact.trim();
    if (contact.length < 3) {
      setContactSuggestions([]);
      return;
    }
    const t = setTimeout(() => contactSearchMutation.mutate(contact), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingForm.contact, activeSlot, resolvedPatientId]);

  async function applyContactMatch(patientId: string) {
    try {
      const detail = await getPatient(patientId);
      setResolvedPatientId(detail.id);
      setMatchSource("contact-search");
      setBookingForm((f) => ({ ...f, ...patientFieldsFrom(detail, false) }));
      setContactSuggestions([]);
    } catch (error) {
      setModalError(describeApiError(error, "Couldn't load that patient."));
    }
  }

  function closeModal() {
    setActiveSlot(null);
    setBookingForm(EMPTY_BOOKING_FORM);
    setResolvedPatientId(null);
    setMatchSource(null);
    setContactSuggestions([]);
    setModalError(null);
  }

  function openSlot(slot: DailySlotRow) {
    if (slot.reserved) return;
    setModalError(null);
    setResolvedPatientId(null);
    setMatchSource(null);
    setContactSuggestions([]);
    setBookingForm(slot.appointmentId ? { ...EMPTY_BOOKING_FORM, status: slot.status ?? "booked" } : EMPTY_BOOKING_FORM);
    setActiveSlot(slot);
  }

  function set<K extends keyof BookingFormValues>(key: K, val: string) {
    setBookingForm((f) => ({ ...f, [key]: val }));
  }

  // Only the Contact field's auto-search should unlink a resolved patient
  // when edited further - and only when that resolution came from the
  // auto-search itself, not from a deliberate Fetch or an already-booked card.
  function setContact(val: string) {
    setBookingForm((f) => ({ ...f, contact: val }));
    if (matchSource === "contact-search") {
      setResolvedPatientId(null);
      setMatchSource(null);
      setContactSuggestions([]);
    }
  }

  const fetchByAppointmentIdMutation = useMutation({
    mutationFn: (id: string) => getAppointmentPatientInfo(id),
    onSuccess: (info) => {
      setResolvedPatientId(info.id);
      setMatchSource("fetch");
      setBookingForm((f) => ({ ...f, ...patientFieldsFrom(info, true) }));
      setContactSuggestions([]);
      setModalError(null);
    },
    onError: (error) => setModalError(describeApiError(error, "Couldn't find that Appointment ID.")),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const patientPayload: PatientFormValues = {
        ...EMPTY_PATIENT_FORM,
        fullName: bookingForm.patientName,
        fatherSpouseName: bookingForm.fatherSpouseName,
        mobile: bookingForm.contact,
        gender: bookingForm.gender,
        ageYears: bookingForm.ageYears,
        ageMonths: bookingForm.ageMonths,
        ageDays: bookingForm.ageDays,
        email: bookingForm.email,
        address: bookingForm.address,
        nationalId: bookingForm.nationalId,
        referredBy: bookingForm.referredBy,
      };
      let patientId = resolvedPatientId;
      let patientNumber: string;
      if (patientId) {
        const updated = await updatePatient(patientId, patientPayload);
        patientNumber = updated.patientNumber;
      } else {
        const created = await registerPatient(patientPayload);
        patientId = created.id;
        patientNumber = created.patientNumber;
      }
      if (activeSlot!.appointmentId) {
        const appt = await setAppointmentStatus(activeSlot!.appointmentId, bookingForm.status);
        return { mode: "updated" as const, appt, patientNumber };
      }
      const appt = await bookAppointment(patientId, doctorId, activeSlot!.slotStart, bookingForm.status);
      return { mode: "booked" as const, appt, patientNumber };
    },
    onSuccess: async (result) => {
      const slot = activeSlot!; // capture before closeModal() clears it
      setMessage({
        tone: "success",
        text: result.mode === "booked"
          ? `Booked ${bookingForm.patientName} at ${formatTime(result.appt.slotStart)}. App.Id: ${result.appt.appId}.`
          : `Updated ${bookingForm.patientName}.`,
      });

      // Patch the card grid's cache directly with what we already know from
      // the response, instead of relying solely on a background
      // invalidate/refetch to flow through to this render - a real-device
      // test showed the corner "Booked/Updated" message firing correctly
      // (so the save itself worked) while the card stayed blank until a
      // manual page refresh, meaning the live refetch wasn't reliably
      // reaching this component. Patching the cache directly can't miss.
      const patchedRow: DailySlotRow = {
        appId: result.appt.appId,
        slotStart: slot.slotStart,
        slotEnd: slot.slotEnd,
        appointmentId: result.appt.id,
        patientNumber: result.patientNumber,
        patientName: bookingForm.patientName,
        patientContact: bookingForm.contact,
        status: bookingForm.status,
        confirmed: result.appt.confirmed,
        reserved: false,
      };
      // Match by parsed instant, not raw string equality - the freshly
      // booked appointment's slotStart comes back from the server having
      // round-tripped through JSON (OffsetDateTime -> string), which can
      // legitimately format the same instant differently (e.g. "+06:00" vs
      // "Z") than the string already sitting in the grid from the earlier
      // GET. Two different strings for the same instant would silently
      // fail a `===` match and leave the row unpatched.
      const targetTime = new Date(slot.slotStart).getTime();
      queryClient.setQueryData<DailySlotRow[]>(summaryQueryKey, (old) =>
        (old ?? []).map((row) => (new Date(row.slotStart).getTime() === targetTime ? patchedRow : row))
      );

      closeModal();
      // Deliberately NOT awaiting a refetch here (and not letting one
      // overwrite what was just set): the direct patch above is already
      // correct and complete from the save response, and a background
      // refetch racing with it was the suspected cause of the card
      // reverting back to blank after appearing to save correctly.
      // invalidateQueries (without refetchType: "active") only marks this
      // query stale for the *next* natural fetch (new mount, date/doctor
      // change) - it won't fire an immediate request that could clobber
      // the patch.
      queryClient.invalidateQueries({ queryKey: summaryQueryKey, refetchType: "none" });
    },
    onError: (error) => setModalError(describeApiError(error, "Couldn't save.")),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelAppointment(id),
    onSuccess: (_result, appointmentId) => {
      // Same direct-cache-patch approach as saveMutation: cancelling frees
      // the slot (backend only counts booked/pending as "occupying" it), so
      // patch this row back to an empty/bookable state immediately, rather
      // than waiting on a refetch.
      queryClient.setQueryData<DailySlotRow[]>(summaryQueryKey, (old) =>
        (old ?? []).map((row) =>
          row.appointmentId === appointmentId
            ? { ...row, appId: null, appointmentId: null, patientNumber: null, patientName: null, patientContact: null, status: null, confirmed: null }
            : row
        )
      );
      queryClient.invalidateQueries({ queryKey: summaryQueryKey, refetchType: "none" });
    },
    onError: (error) => setMessage({ tone: "error", text: describeApiError(error, "Couldn't cancel that appointment.") }),
  });

  function handleDelete(e: MouseEvent, s: DailySlotRow) {
    e.stopPropagation();
    if (!s.appointmentId) return;
    if (confirm("Cancel this appointment?")) cancelMutation.mutate(s.appointmentId);
  }

  function handlePrint(e: MouseEvent, s: DailySlotRow) {
    e.stopPropagation();
    setPrintSlot(s);
  }

  function handleSave() {
    setModalError(null);
    if (!bookingForm.contact.trim()) return setModalError("Contact is required.");
    if (!bookingForm.patientName.trim()) return setModalError("Patient is required.");
    if (!bookingForm.fatherSpouseName.trim()) return setModalError("Father/Spouse Name is required.");
    if (!bookingForm.status) return setModalError("Status is required.");
    saveMutation.mutate();
  }

  return (
    <div>
      <div className="print:hidden">
        <AppointmentTabs />
        <h2 className="mb-4 text-2xl font-semibold">Book Appointment</h2>

        {message && (
          <p className={`mb-4 text-sm ${message.tone === "error" ? "text-red-600" : "text-green-600"}`}>{message.text}</p>
        )}

        <Card className="mb-6">
          <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                min={todayIso()}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={onlyAvailableDoctors} onChange={(e) => setOnlyAvailableDoctors(e.target.checked)} />
                Available Slot's Doctor
              </label>
            </div>
            <div>
              <Label>Department</Label>
              <Select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setDoctorId(""); }}>
                <option value="">Any</option>
                {(departments ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Speciality</Label>
              <Input value={specialty} onChange={(e) => { setSpecialty(e.target.value); setDoctorId(""); }} placeholder="e.g. Cardiology" />
            </div>
            <div>
              <Label>Doctor</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                <option value="">Select…</option>
                {(doctors ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.fullName}{d.departmentName ? ` (${d.departmentName})` : ""}</option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        {doctorId && date && (
          <>
            <p className="mb-3 text-sm text-slate-500">
              Doctor : <span className="font-medium text-slate-700 dark:text-slate-200">{selectedDoctor?.fullName ?? ""}</span>
              {"  |  "}Dept : <span className="font-medium text-slate-700 dark:text-slate-200">{selectedDoctor?.departmentName ?? ""}</span>
              {"  |  "}Date : <span className="font-medium text-slate-700 dark:text-slate-200">{date}</span>
            </p>

            {slotsLoading && <p className="text-sm text-slate-400">Loading…</p>}
            {slotsError && <p className="text-sm text-red-600">{describeApiError(slotsErrorObj, "Couldn't load slots.")}</p>}
            {!slotsLoading && !slotsError && (daySlots ?? []).length === 0 && (
              <p className="text-sm text-slate-400">This doctor has no schedule on this day.</p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(daySlots ?? []).map((s, idx) => (
                <div
                  key={s.slotStart}
                  role={s.reserved ? undefined : "button"}
                  tabIndex={s.reserved ? undefined : 0}
                  onClick={() => openSlot(s)}
                  onKeyDown={(e) => { if (!s.reserved && (e.key === "Enter" || e.key === " ")) openSlot(s); }}
                  className={`rounded-xl border p-3 text-left text-sm shadow-sm transition-colors ${cardClasses(s)}`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Appointment : {idx + 1}</span>
                    <div className="flex items-center gap-2">
                      {s.appointmentId && (
                        <>
                          <button type="button" onClick={(e) => handlePrint(e, s)} aria-label="Print slip" className="text-slate-400 hover:text-slate-600">
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={(e) => handleDelete(e, s)} aria-label="Cancel appointment" className="text-red-400 hover:text-red-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {!s.reserved && (
                        <button type="button" onClick={() => openSlot(s)} aria-label="Edit" className="text-slate-400 hover:text-slate-600">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <dl className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex justify-between"><dt>App.Id</dt><dd className="text-slate-700 dark:text-slate-200">{s.appointmentId ? s.appId ?? "" : ""}</dd></div>
                    <div className="flex justify-between"><dt>Time</dt><dd className="text-slate-700 dark:text-slate-200">{formatTime(s.slotStart)} - {formatTime(s.slotEnd)}</dd></div>
                    <div className="flex justify-between"><dt>Name</dt><dd className="truncate text-slate-700 dark:text-slate-200">{s.patientName ?? ""}</dd></div>
                    <div className="flex justify-between"><dt>Contact</dt><dd className="text-slate-700 dark:text-slate-200">{s.patientContact ?? ""}</dd></div>
                    <div className="flex justify-between"><dt>Status</dt><dd className="text-slate-700 dark:text-slate-200">{slotStatusLabel(s)}</dd></div>
                  </dl>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Printable slip - the standard patient-info slip (see PrintCard). */}
      {printSlot && (
        <PrintCard>
          <p className="font-semibold">{selectedDoctor?.fullName}</p>
          <p>{selectedDoctor?.departmentName}</p>
          <hr className="my-2" />
          <p>App.Id: {printSlot.appId}</p>
          <p>Date: {date}</p>
          <p>Time: {formatTime(printSlot.slotStart)} - {formatTime(printSlot.slotEnd)}</p>
          <p>Patient: {printSlot.patientName}</p>
          <p>Contact: {printSlot.patientContact}</p>
          <p>Status: {slotStatusLabel(printSlot)}</p>
        </PrintCard>
      )}

      {activeSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 print:hidden" onClick={closeModal}>
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Appointment Booking - {formatTime(activeSlot.slotStart)} - {formatTime(activeSlot.slotEnd)}</h3>
              <button type="button" onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <Label>Appointment ID</Label>
                <div className="flex gap-2 sm:w-1/2 sm:pr-1.5">
                  <Input value={bookingForm.appointmentIdLookup} onChange={(e) => set("appointmentIdLookup", e.target.value)} placeholder="Previous App.Id, e.g. 108920" />
                  <Button
                    type="button" variant="outline"
                    onClick={() => fetchByAppointmentIdMutation.mutate(bookingForm.appointmentIdLookup)}
                    disabled={!bookingForm.appointmentIdLookup || fetchByAppointmentIdMutation.isPending}
                  >
                    {fetchByAppointmentIdMutation.isPending ? "…" : "Fetch"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Contact <span className="text-red-500">*</span></Label>
                  <Input
                    value={bookingForm.contact}
                    onChange={(e) => setContact(e.target.value)}
                    onBlur={() => {
                      const c = bookingForm.contact.trim();
                      if (!activeSlot?.appointmentId && !resolvedPatientId && c.length >= 3) {
                        contactSearchMutation.mutate(c);
                      }
                    }}
                    required
                  />
                  {contactSearchMutation.isPending && <p className="mt-1 text-xs text-slate-400">Searching…</p>}
                  {contactSuggestions.length > 0 && (
                    <div className="mt-1 space-y-1 rounded-lg border border-slate-200 p-2 dark:border-slate-800">
                      {contactSuggestions.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyContactMatch(p.id)}
                          className="block w-full rounded-lg px-2 py-1 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          {p.fullName} - UH {p.patientNumber}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <Label>Patient <span className="text-red-500">*</span></Label>
                  <Input value={bookingForm.patientName} onChange={(e) => set("patientName", e.target.value)} required />
                </div>
                <div>
                  <Label>Father/Spouse Name <span className="text-red-500">*</span></Label>
                  <Input value={bookingForm.fatherSpouseName} onChange={(e) => set("fatherSpouseName", e.target.value)} required />
                </div>
                <div>
                  <Label>Gender</Label>
                  <Select value={bookingForm.gender} onChange={(e) => set("gender", e.target.value)}>
                    <option value="">Select…</option>
                    {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Age</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <Input type="number" min={0} placeholder="Y" value={bookingForm.ageYears} onChange={(e) => set("ageYears", e.target.value)} />
                    <Input type="number" min={0} max={11} placeholder="M" value={bookingForm.ageMonths} onChange={(e) => set("ageMonths", e.target.value)} />
                    <Input type="number" min={0} max={30} placeholder="D" value={bookingForm.ageDays} onChange={(e) => set("ageDays", e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={bookingForm.email} onChange={(e) => set("email", e.target.value)} />
                </div>
                <div>
                  <Label>Address</Label>
                  <Input value={bookingForm.address} onChange={(e) => set("address", e.target.value)} />
                </div>
                <div>
                  <Label>Passport/NID</Label>
                  <Input value={bookingForm.nationalId} onChange={(e) => set("nationalId", e.target.value)} />
                </div>
                <div>
                  <Label>Reference</Label>
                  <Input value={bookingForm.referredBy} onChange={(e) => set("referredBy", e.target.value)} placeholder="Who referred the patient" />
                </div>
                <div>
                  <Label>Status <span className="text-red-500">*</span></Label>
                  <Select value={bookingForm.status} onChange={(e) => set("status", e.target.value)}>
                    {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Select>
                </div>
              </div>

              {modalError && <p className="text-sm text-red-600">{modalError}</p>}
              <Button className="w-full" onClick={handleSave} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
