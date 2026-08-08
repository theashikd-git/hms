// File: hms-frontend/src/api/opdBilling.ts
import { api } from "@/lib/api";

// ---------------------------------------------------------------------
// Cash Register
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
  (await api.post<{ data: CashRegisterRow }>("/cash-registers/open", { openingBalance })).data.data;

// Returns null data when the current user has no open register right now.
export const getActiveCashRegister = async (): Promise<CashRegisterRow | null> =>
  (await api.get<{ data: CashRegisterRow | null }>("/cash-registers/active")).data.data;

export const getCashCount = async (registerId: string): Promise<CashCountRow> =>
  (await api.get<{ data: CashCountRow }>(`/cash-registers/${registerId}/cash-count`)).data.data;

export const closeCashRegister = async (registerId: string): Promise<CashRegisterRow> =>
  (await api.post<{ data: CashRegisterRow }>(`/cash-registers/${registerId}/close`)).data.data;

// Billing & Account's cash-handover queue: every closed OPD register this
// cashier hasn't had received yet. The same cashier can't open a new
// register until it's received - see openCashRegister's HANDOVER_NOT_RECEIVED error.
export const listPendingHandovers = async (): Promise<CashRegisterRow[]> =>
  (await api.get<{ data: CashRegisterRow[] }>("/cash-registers/handovers/pending")).data.data;

export const receiveHandover = async (
  registerId: string, receivedAmount: number, note?: string
): Promise<CashRegisterRow> =>
  (await api.post<{ data: CashRegisterRow }>(`/cash-registers/handovers/${registerId}/receive`, { receivedAmount, note }))
    .data.data;

// Billing & Account's Report: every OPD handover received in [from, to],
// optionally filtered to a cashier/receiver Name.
export const getReceivedHandovers = async (from: string, to: string, name?: string): Promise<CashRegisterRow[]> =>
  (await api.get<{ data: CashRegisterRow[] }>("/cash-registers/handovers/received", { params: { from, to, name: name || undefined } }))
    .data.data;

// ---------------------------------------------------------------------
// OPD Bills
// ---------------------------------------------------------------------

export interface OpdBillItemInput {
  doctorId?: string;
  description: string;
  unitPrice: number;
  quantity: number;
}

export interface OpdBillItemRow {
  id: string;
  doctorId: string | null;
  description: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OpdBillRow {
  id: string;
  billNo: number;
  patientId: string;
  patientNumber: string | null;
  patientName: string;
  registerId: string;
  marketerId: string | null;
  marketerName: string | null;
  subTotal: number;
  discount: number;
  netPayable: number;
  paymentMethod: string;
  cashReceived: number;
  changeAmount: number;
  status: "confirmed" | "refunded" | "partially_refunded";
  createdAt: string;
  items: OpdBillItemRow[];
  billedByName: string | null;
}

export interface OpdBillRequest {
  patientId: string;
  marketerId?: string;
  items: OpdBillItemInput[];
  discount: number;
  paymentMethod: string;
  cashReceived: number;
}

export const confirmOpdBill = async (req: OpdBillRequest): Promise<OpdBillRow> =>
  (await api.post<{ data: OpdBillRow }>("/opd-bills", req)).data.data;

export const getOpdBillByNo = async (billNo: number | string): Promise<OpdBillRow> =>
  (await api.get<{ data: OpdBillRow }>(`/opd-bills/by-bill-no/${billNo}`)).data.data;

// One row per bill confirmed that day - OPD ID, patient, amount, and the
// doctor(s) billed on it (not an aggregate count).
export interface OpdDailySummaryRow {
  billNo: number;
  patientName: string;
  amount: number;
  doctorNames: string;
  status: "confirmed" | "refunded" | "partially_refunded";
}

export const getOpdDailySummary = async (date: string): Promise<OpdDailySummaryRow[]> =>
  (await api.get<{ data: OpdDailySummaryRow[] }>("/opd-bills/daily-summary", { params: { date } })).data.data;

// ---------------------------------------------------------------------
// Refund requests
// ---------------------------------------------------------------------

export interface RefundRequestRow {
  id: string;
  billId: string;
  billNo: number;
  billNetPayable: number;
  requestedAmount: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  reviewNote: string | null;
  createdAt: string;
  requestedBy: string | null;
}

export const createRefundRequest = async (
  billNo: number, requestedAmount: number, reason: string
): Promise<RefundRequestRow> =>
  (await api.post<{ data: RefundRequestRow }>("/refund-requests", { billNo, requestedAmount, reason })).data.data;

export const listPendingRefundRequests = async (): Promise<RefundRequestRow[]> =>
  (await api.get<{ data: RefundRequestRow[] }>("/refund-requests/pending")).data.data;

export const reviewRefundRequest = async (
  id: string, decision: "approve" | "reject", note?: string
): Promise<RefundRequestRow> =>
  (await api.patch<{ data: RefundRequestRow }>(`/refund-requests/${id}/review`, { decision, note })).data.data;
