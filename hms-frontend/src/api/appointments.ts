// File: hms-frontend/src/api/appointments.ts
import { api } from "@/lib/api";
import type { PatientDetail } from "@/api/patients";

export interface DepartmentRow {
  id: string;
  departmentNumber: number;
  name: string;
}

export const listDepartments = async (): Promise<DepartmentRow[]> =>
  (await api.get<{ data: DepartmentRow[] }>("/departments")).data.data;

export const createDepartment = async (values: Record<string, string>) =>
  (await api.post("/departments", values)).data;

export interface DoctorRow {
  id: string;
  doctorNumber: number;
  fullName: string;
  departmentId: string | null;
  departmentName: string | null;
  unit: string | null;
  specialtyName: string | null;
  designation: string | null;
  degree: string | null;
  institutionName: string | null;
  bmdcRegNo: string | null;
  contactNo: string | null;
  reserveSerials: string | null;
  visitingTime: string | null;
  availableDays: string | null;
  outdoorFee: number | null;
  indoorFee: number | null;
  note: string | null;
  photoBase64: string | null;
  status: string;
  slotDurationMinutes: number;
}

export interface DoctorSearchFilters {
  name?: string;
  departmentId?: string;
  designation?: string;
  specialty?: string;
  /** ISO date (YYYY-MM-DD) - when set, only doctors with a free slot that date are returned. */
  availableOn?: string;
}

export const searchDoctors = async (filters: DoctorSearchFilters = {}): Promise<DoctorRow[]> =>
  (await api.get<{ data: DoctorRow[] }>("/doctors", { params: filters })).data.data;

export const listDoctors = () => searchDoctors();

// values.departmentId must be a real department id (from listDepartments) -
// the New Doctor form populates that select dynamically. values.specialty
// is free text: the backend finds-or-creates it.
export const createDoctor = async (values: Record<string, string>) =>
  (await api.post("/doctors", values)).data;

// Admin > Doctors' Edit form - same payload shape as createDoctor, PUT to the existing doctor's id.
export const updateDoctor = async (id: string, values: Record<string, string>) =>
  (await api.put(`/doctors/${id}`, values)).data;

export interface AvailabilityRow {
  id: string;
  doctorId: string;
  doctorName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotRangeMinutes: number;
  active: boolean;
}

export const listAvailability = async (doctorId?: string): Promise<AvailabilityRow[]> =>
  (await api.get<{ data: AvailabilityRow[] }>("/doctor-availability", { params: doctorId ? { doctorId } : undefined })).data.data;

// values.applyToAllDaysExceptFriday: "true"/"false" string - the "All Days
// Except Friday" checkbox. When true, dayOfWeek is ignored server-side and
// the response is one row per created day instead of a single row.
export const createAvailability = async (values: Record<string, string>): Promise<AvailabilityRow[]> =>
  (await api.post<{ data: AvailabilityRow[] }>("/doctor-availability", values)).data.data;

export const updateAvailability = async (id: string, values: Record<string, string>): Promise<AvailabilityRow> =>
  (await api.put<{ data: AvailabilityRow }>(`/doctor-availability/${id}`, values)).data.data;

export const setAvailabilityActive = async (id: string, active: boolean): Promise<AvailabilityRow> =>
  (await api.patch<{ data: AvailabilityRow }>(`/doctor-availability/${id}/active`, { active })).data.data;

export const deleteAvailability = async (id: string): Promise<void> => {
  await api.delete(`/doctor-availability/${id}`);
};

export interface AppointmentRow {
  id: string;
  patientId: string;
  patientName: string;
  patientNumber: string | null;
  patientMobile: string | null;
  doctorId: string;
  doctorName: string;
  slotStart: string;
  slotEnd: string;
  status: string;
  tokenNo: number | null;
  confirmed: boolean;
  /** Plain globally-unique auto-increment integer id (V15) - shown on the card, used for Fetch, printed on the slip. */
  appId: number | null;
}

export interface DailySlotRow {
  /** Null for an empty (unbooked) slot. */
  appId: number | null;
  slotStart: string;
  slotEnd: string;
  appointmentId: string | null;
  patientNumber: string | null;
  patientName: string | null;
  patientContact: string | null;
  status: string | null;
  confirmed: boolean | null;
  /** True when this empty slot is blocked by the doctor's Reserve Serials list. */
  reserved: boolean;
}

export const getAvailableSlots = async (doctorId: string, date: string): Promise<string[]> =>
  (await api.get<{ data: string[] }>(`/doctors/${doctorId}/available-slots`, { params: { date } })).data.data;

export const getDailySummary = async (doctorId: string, date: string): Promise<DailySlotRow[]> =>
  (await api.get<{ data: DailySlotRow[] }>(`/doctors/${doctorId}/daily-summary`, { params: { date } })).data.data;

export const bookAppointment = async (
  patientId: string, doctorId: string, slotStart: string, status?: string
): Promise<AppointmentRow> =>
  (await api.post<{ data: AppointmentRow }>("/appointments", { patientId, doctorId, slotStart, status })).data.data;

/** Status dropdown in the booking modal, and the card grid's delete/cancel icon (status="cancelled"). */
export const setAppointmentStatus = async (id: string, status: string): Promise<AppointmentRow> =>
  (await api.patch<{ data: AppointmentRow }>(`/appointments/${id}/status`, { status })).data.data;

export const cancelAppointment = (id: string) => setAppointmentStatus(id, "cancelled");

/**
 * Full patient record returned by "Appointment ID -> Fetch" (keyed off the
 * friendly integer app_id, V15) and used to prefill the booking modal when
 * opening an already-booked card. Reuses PatientDetail (same shape the
 * backend actually returns) rather than a bespoke subset, so dateOfBirth is
 * always present for live age calculation - see lib/age.ts.
 */
export type AppointmentPatientInfo = PatientDetail;

export const getAppointmentPatientInfo = async (appId: number | string): Promise<AppointmentPatientInfo> =>
  (await api.get<{ data: AppointmentPatientInfo }>(`/appointments/by-app-id/${appId}/patient-info`)).data.data;

export interface AppointmentSearchFilters {
  doctorId?: string;
  departmentId?: string;
  specialty?: string;
  patientName?: string;
  patientRegNo?: string;
  token?: string;
  status?: string;
  date?: string;
  from?: string;
  to?: string;
}

export const searchAppointments = async (filters: AppointmentSearchFilters = {}): Promise<AppointmentRow[]> =>
  (await api.get<{ data: AppointmentRow[] }>("/appointments", { params: filters })).data.data;

export const listAppointments = (params?: { doctorId?: string; date?: string }) => searchAppointments(params);

export interface DoctorScheduleSummaryRow {
  doctorId: string;
  doctorName: string;
  totalSlots: number;
  booked: number;
  reserved: number;
  available: number;
}

export const getScheduleSummary = async (date: string, doctorId?: string): Promise<DoctorScheduleSummaryRow[]> =>
  (await api.get<{ data: DoctorScheduleSummaryRow[] }>("/schedule-summary", { params: { date, doctorId } })).data.data;
