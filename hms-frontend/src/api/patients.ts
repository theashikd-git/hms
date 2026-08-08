// File: hms-frontend/src/api/patients.ts
import { api } from "@/lib/api";
import { todayIso } from "@/lib/date";

export interface PatientFormValues {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  ageYears: string;
  ageMonths: string;
  ageDays: string;
  fatherSpouseName: string;
  motherName: string;
  religion: string;
  mobile: string;
  email: string;
  address: string;
  referredBy: string;
  maritalStatus: string;
  nationalId: string;
  occupation: string;
  bloodGroup: string;
  cardType: string;
  cardIssueDate: string;
  cardStatus: string;
  photoBase64: string;
  houseNo: string;
  roadNo: string;
  area: string;
  postOffice: string;
  policeStation: string;
  upazila: string;
  district: string;
  country: string;
  contactPersonName: string;
  contactPersonRelation: string;
  contactPersonAddress: string;
  contactPersonPhone: string;
  appointmentId: string;
}

export interface PatientDetail extends PatientFormValues {
  id: string;
  patientNumber: string;
}

export interface PatientSummary {
  id: string;
  patientNumber: string;
  fullName: string;
  gender: string | null;
  religion: string | null;
  mobile: string | null;
  dateOfBirth: string | null;
}

export interface PatientSearchFilters {
  from?: string;
  to?: string;
  patientNumber?: string;
  name?: string;
  gender?: string;
  religion?: string;
  mobile?: string;
  address?: string;
  dateOfBirth?: string;
}

function toRequestPayload(values: PatientFormValues) {
  return {
    ...values,
    ageYears: values.ageYears ? Number(values.ageYears) : null,
    ageMonths: values.ageMonths ? Number(values.ageMonths) : null,
    ageDays: values.ageDays ? Number(values.ageDays) : null,
    dateOfBirth: values.dateOfBirth || null,
    cardIssueDate: values.cardIssueDate || null,
    // national_id has a UNIQUE constraint (V3) - sending "" instead of null
    // when it's left blank means a second patient with no NID collides with
    // the first ("" is a real, non-null value as far as the constraint is
    // concerned; only NULL is allowed to repeat). Same treatment as
    // dateOfBirth/cardIssueDate above.
    nationalId: values.nationalId || null,
  };
}

export const registerPatient = async (values: PatientFormValues): Promise<PatientDetail> =>
  (await api.post<{ data: PatientDetail }>("/patients", toRequestPayload(values))).data.data;

export const updatePatient = async (id: string, values: PatientFormValues): Promise<PatientDetail> =>
  (await api.put<{ data: PatientDetail }>(`/patients/${id}`, toRequestPayload(values))).data.data;

export const getPatient = async (id: string): Promise<PatientDetail> =>
  (await api.get<{ data: PatientDetail }>(`/patients/${id}`)).data.data;

export const searchPatients = async (filters: PatientSearchFilters): Promise<PatientSummary[]> =>
  (await api.get<{ data: PatientSummary[] }>("/patients", { params: filters })).data.data;

// Appointment Booking modal's Contact-field auto-search: matches the
// patient's own mobile OR a guardian's/family member's contact number
// (contactPersonPhone), since the same number is often reused across a household.
export const searchPatientsByContact = async (contact: string): Promise<PatientSummary[]> =>
  (await api.get<{ data: PatientSummary[] }>("/patients/by-contact", { params: { contact } })).data.data;

// "App.Id -> Fetch": pulls the patient already linked to an existing
// appointment, keyed off the friendly integer app_id (V15) - backed by
// AppointmentService.patientInfoForAppId.
export const fetchByAppointmentId = async (appId: number | string): Promise<Partial<PatientFormValues>> =>
  (await api.get<{ data: Partial<PatientFormValues> }>(`/appointments/by-app-id/${appId}/patient-info`)).data.data;

export const EMPTY_PATIENT_FORM: PatientFormValues = {
  fullName: "", dateOfBirth: "", gender: "", ageYears: "", ageMonths: "", ageDays: "",
  fatherSpouseName: "", motherName: "", religion: "", mobile: "", email: "", address: "", referredBy: "", maritalStatus: "",
  nationalId: "", occupation: "", bloodGroup: "", cardType: "regular",
  cardIssueDate: todayIso(), cardStatus: "not_issued", photoBase64: "",
  houseNo: "", roadNo: "", area: "", postOffice: "", policeStation: "", upazila: "",
  district: "", country: "Bangladesh", contactPersonName: "", contactPersonRelation: "",
  contactPersonAddress: "", contactPersonPhone: "", appointmentId: "",
};