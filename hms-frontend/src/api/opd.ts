import { api } from "@/lib/api";

export interface OpdVisitRow {
  id: string;
  patientId: string;
  doctorId: string;
  symptoms?: string;
  fee?: number;
  status: string;
}

// OPD backend not built yet (clinical.encounters + opd_consultations exist from V5).
export const listOpdVisits = async (): Promise<OpdVisitRow[]> =>
  (await api.get<{ data: OpdVisitRow[] }>("/opd/visits")).data.data;

export const createOpdVisit = async (values: Record<string, string>) =>
  (await api.post("/opd/visits", values)).data;
