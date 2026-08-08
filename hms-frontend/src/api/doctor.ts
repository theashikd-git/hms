import { api } from "@/lib/api";

export interface PrescriptionRow {
  id: string;
  patientId: string;
  encounterId: string;
  notes?: string;
}

// Doctor dashboard backend not built yet (clinical.prescriptions table exists from V5;
// discharge certificates reuse the IPD discharge summary once IPD UI/Doctor flow are linked).
export const listPrescriptions = async (): Promise<PrescriptionRow[]> =>
  (await api.get<{ data: PrescriptionRow[] }>("/prescriptions")).data.data;

export const createPrescription = async (values: Record<string, string>) =>
  (await api.post("/prescriptions", values)).data;
