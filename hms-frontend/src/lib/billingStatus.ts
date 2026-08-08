// File: hms-frontend/src/lib/billingStatus.ts
// Shared between OpdInvoice/DiagInvoice (and anywhere else a bill's status
// needs to read as a payment state on a printed invoice) - a confirmed bill
// has already collected payment (cashReceived is captured at confirm time),
// so "confirmed" reads as PAID on the printout rather than the internal
// status name.
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  confirmed: "PAID",
  refunded: "REFUNDED",
  partially_refunded: "PARTIALLY REFUNDED",
};
