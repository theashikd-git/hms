// File: hms-frontend/src/api/auditLog.ts
// System-wide Activity Log, per explicit user request: "make a activity log
// for record all the things, like anythings they change it will recorded".
import { api } from "@/lib/api";

export interface AuditLogRow {
  id: string;
  occurredAt: string;
  module: string;
  action: string;
  performedBy: string | null;
  performedByName: string | null;
  logDetail: string;
  patientId: string | null;
  patientNumber: string | null;
  opdBillNo: number | null;
  diagId: number | null;
}

export interface AuditLogSearchParams {
  from: string;
  to: string;
  hid?: string;
  opdId?: number;
  diagId?: number;
  name?: string;
}

export const searchAuditLogs = async (params: AuditLogSearchParams): Promise<AuditLogRow[]> =>
  (
    await api.get<{ data: AuditLogRow[] }>("/audit-logs", {
      params: {
        from: params.from,
        to: params.to,
        hid: params.hid || undefined,
        opdId: params.opdId || undefined,
        diagId: params.diagId || undefined,
        name: params.name || undefined,
      },
    })
  ).data.data;
