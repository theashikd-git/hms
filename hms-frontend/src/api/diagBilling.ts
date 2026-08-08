// File: hms-frontend/src/api/diagBilling.ts
// Structural mirror of api/opdBilling.ts for the Diagnostics Billing
// module: DIAG ID instead of OPD ID, an admin-managed test catalog instead
// of doctor line items / marketers, and its own separate Cash Register.
// Named diagBilling (not diagnostics) to avoid colliding with the
// pre-existing, unrelated api/diagnostics.ts (unbuilt Lab Orders/Imaging
// clinical placeholder used by DiagnosticsPage.tsx - out of scope here).
import { api } from "@/lib/api";

// ---------------------------------------------------------------------
// Diagnostic Tests (admin-managed catalog)
// ---------------------------------------------------------------------

export interface DiagnosticTestRow {
  id: string;
  testNumber: number;
  name: string;
  price: number;
}

export const listDiagnosticTests = async (name?: string): Promise<DiagnosticTestRow[]> =>
  (await api.get<{ data: DiagnosticTestRow[] }>("/diagnostic-tests", { params: name ? { name } : undefined })).data
    .data;

export const createDiagnosticTest = async (values: { name: string; price: number }): Promise<DiagnosticTestRow> =>
  (await api.post<{ data: DiagnosticTestRow }>("/diagnostic-tests", values)).data.data;

// ---------------------------------------------------------------------
// Cash Register (Diagnostics' own, separate from OPD's)
// ---------------------------------------------------------------------

export interface CashRegisterRow {
  id: string;
  openedAt: string;
  openingBalance: number;
  closedAt: string | null;
  closingBalance: number | null;
  totalCollected: number | null;
  totalRefunded: number | null;
  status: "open" | "closed";
  cashierId: string | null;
  cashierName: string | null;
  receivedAt: string | null;
  receivedAmount: number | null;
  receivedBy: string | null;
  receivedByName: string | null;
  receivedNote: string | null;
}

export interface CashCountRow {
  registerId: string;
  openingBalance: number;
  totalCollected: number;
  totalRefunded: number;
  runningBalance: number;
  billCount: number;
}

export const openCashRegister = async (openingBalance: number): Promise<CashRegisterRow> =>
  (await api.post<{ data: CashRegisterRow }>("/diag-cash-registers/open", { openingBalance })).data.data;

// Returns null data when the current user has no open register right now.
export const getActiveCashRegister = async (): Promise<CashRegisterRow | null> =>
  (await api.get<{ data: CashRegisterRow | null }>("/diag-cash-registers/active")).data.data;

export const getCashCount = async (registerId: string): Promise<CashCountRow> =>
  (await api.get<{ data: CashCountRow }>(`/diag-cash-registers/${registerId}/cash-count`)).data.data;

export const closeCashRegister = async (registerId: string): Promise<CashRegisterRow> =>
  (await api.post<{ data: CashRegisterRow }>(`/diag-cash-registers/${registerId}/close`)).data.data;

// Billing & Account's cash-handover queue: every closed Diagnostics
// register this cashier hasn't had received yet. The same cashier can't
// open a new register until it's received - see openCashRegister's
// HANDOVER_NOT_RECEIVED error.
export const listPendingHandovers = async (): Promise<CashRegisterRow[]> =>
  (await api.get<{ data: CashRegisterRow[] }>("/diag-cash-registers/handovers/pending")).data.data;

export const receiveHandover = async (
  registerId: string, receivedAmount: number, note?: string
): Promise<CashRegisterRow> =>
  (await api.post<{ data: CashRegisterRow }>(`/diag-cash-registers/handovers/${registerId}/receive`, { receivedAmount, note }))
    .data.data;

// Billing & Account's Report: every Diagnostics handover received in
// [from, to], optionally filtered to a cashier/receiver Name.
export const getReceivedHandovers = async (from: string, to: string, name?: string): Promise<CashRegisterRow[]> =>
  (await api.get<{ data: CashRegisterRow[] }>("/diag-cash-registers/handovers/received", { params: { from, to, name: name || undefined } }))
    .data.data;

// ---------------------------------------------------------------------
// Diagnostics Bills
// ---------------------------------------------------------------------

export interface DiagBillItemInput {
  testId: string;
  description: string;
  unitPrice: number;
  quantity: number;
}

export interface DiagBillItemRow {
  id: string;
  testId: string;
  testName: string;
  description: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface DiagBillRow {
  id: string;
  diagId: number;
  patientId: string;
  patientNumber: string | null;
  patientName: string;
  registerId: string;
  subTotal: number;
  discount: number;
  netPayable: number;
  paymentMethod: string;
  cashReceived: number;
  changeAmount: number;
  status: "confirmed" | "refunded" | "partially_refunded";
  createdAt: string;
  items: DiagBillItemRow[];
  billedByName: string | null;
}

export interface DiagBillRequest {
  patientId: string;
  items: DiagBillItemInput[];
  discount: number;
  paymentMethod: string;
  cashReceived: number;
}

export const confirmDiagBill = async (req: DiagBillRequest): Promise<DiagBillRow> =>
  (await api.post<{ data: DiagBillRow }>("/diag-bills", req)).data.data;

export const getDiagBillByDiagId = async (diagId: number | string): Promise<DiagBillRow> =>
  (await api.get<{ data: DiagBillRow }>(`/diag-bills/by-diag-id/${diagId}`)).data.data;

// One row per bill confirmed that day - DIAG ID, patient, amount, and the
// test(s) billed on it (not an aggregate count).
export interface DiagDailySummaryRow {
  diagId: number;
  patientName: string;
  amount: number;
  testNames: string;
  status: "confirmed" | "refunded" | "partially_refunded";
}

export const getDiagDailySummary = async (date: string): Promise<DiagDailySummaryRow[]> =>
  (await api.get<{ data: DiagDailySummaryRow[] }>("/diag-bills/daily-summary", { params: { date } })).data.data;

// ---------------------------------------------------------------------
// Refund requests (Diagnostics' own queue - Admin's "Refund, Diagnostics" tab)
// ---------------------------------------------------------------------

export interface RefundRequestRow {
  id: string;
  billId: string;
  diagId: number;
  billNetPayable: number;
  requestedAmount: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  reviewNote: string | null;
  createdAt: string;
  requestedBy: string | null;
}

export const createRefundRequest = async (
  diagId: number, requestedAmount: number, reason: string
): Promise<RefundRequestRow> =>
  (await api.post<{ data: RefundRequestRow }>("/diag-refund-requests", { diagId, requestedAmount, reason })).data
    .data;

export const listPendingRefundRequests = async (): Promise<RefundRequestRow[]> =>
  (await api.get<{ data: RefundRequestRow[] }>("/diag-refund-requests/pending")).data.data;

export const reviewRefundRequest = async (
  id: string, decision: "approve" | "reject", note?: string
): Promise<RefundRequestRow> =>
  (await api.patch<{ data: RefundRequestRow }>(`/diag-refund-requests/${id}/review`, { decision, note })).data.data;
