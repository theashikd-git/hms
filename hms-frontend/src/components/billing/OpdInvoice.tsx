// File: hms-frontend/src/components/billing/OpdInvoice.tsx
// The full A4 OPD bill printout - extracted out of OpdPage's own bill-
// confirmation screen so the same invoice layout can also be triggered
// per-row from OpdDailySummaryPage (print beside Status) without duplicating
// the JSX. Layout follows the hospital's standard bill format: logo box +
// centered header, ID/Patient/Contact/Sex/Age on the left and Date/Address/
// Upazila/District/Country on the right, an SL/Service/Rate/Qty/Total
// table, an amount-in-words line, totals + a payment-status stamp, and a
// "User" + footer line at the bottom.
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { InvoiceSheet } from "@/components/shared/InvoiceSheet";
import { money } from "@/lib/money";
import { amountInWords } from "@/lib/numberToWords";
import { formatAge } from "@/lib/age";
import { PAYMENT_STATUS_LABEL } from "@/lib/billingStatus";
import { HOSPITAL_NAME, HOSPITAL_ADDRESS, HOSPITAL_PHONE, INVOICE_FOOTER_TEXT } from "@/lib/hospitalInfo";
import { getPatient } from "@/api/patients";
import type { OpdBillRow } from "@/api/opdBilling";

const STAMP_TONE: Record<string, string> = {
  confirmed: "border-emerald-600 text-emerald-600",
  refunded: "border-red-600 text-red-600",
  partially_refunded: "border-amber-600 text-amber-600",
};

interface OpdInvoiceProps {
  bill: OpdBillRow;
  /** Auto-triggers window.print() once the patient details finish loading - used by the Daily Summary's per-row print, where there's no manual Print button to wait for the user to click. */
  autoPrint?: boolean;
}

export function OpdInvoice({ bill, autoPrint = false }: OpdInvoiceProps) {
  const { data: patient, isSuccess } = useQuery({
    queryKey: ["patient", bill.patientId],
    queryFn: () => getPatient(bill.patientId),
    enabled: !!bill.patientId,
  });

  useEffect(() => {
    if (!autoPrint || !isSuccess) return;
    const t = setTimeout(() => window.print(), 80);
    return () => clearTimeout(t);
  }, [autoPrint, isSuccess]);

  return (
    <InvoiceSheet>
      <div className="mb-4 flex items-start justify-between">
        <div className="h-16 w-24 rounded border border-slate-300" />
        <div className="flex-1 text-center">
          <h1 className="text-xl font-bold text-emerald-700">{HOSPITAL_NAME}</h1>
          {HOSPITAL_ADDRESS && <p className="text-xs text-slate-600">{HOSPITAL_ADDRESS}</p>}
          {HOSPITAL_PHONE && <p className="text-xs text-slate-600">Phone: {HOSPITAL_PHONE}</p>}
        </div>
        <div className="h-16 w-24" />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4 border-y border-slate-200 py-3 text-xs">
        <div className="space-y-0.5">
          <p><span className="font-semibold">ID NO:</span> OPD-{bill.billNo} {bill.patientNumber ? `/ ${bill.patientNumber}` : ""}</p>
          <p><span className="font-semibold">Patient:</span> {bill.patientName}</p>
          <p><span className="font-semibold">Contact No:</span> {patient?.mobile ?? ""}</p>
          <p><span className="font-semibold">Sex:</span> {patient?.gender ?? ""}</p>
          <p><span className="font-semibold">Age:</span> {patient ? formatAge(patient.dateOfBirth, patient.ageYears, patient.ageMonths, patient.ageDays) : ""}</p>
        </div>
        <div className="space-y-0.5 text-right">
          <p><span className="font-semibold">Date:</span> {new Date(bill.createdAt).toLocaleString()}</p>
          <p><span className="font-semibold">Address:</span> {patient?.address ?? ""}</p>
          <p><span className="font-semibold">Upazila:</span> {patient?.upazila ?? ""}</p>
          <p><span className="font-semibold">District:</span> {patient?.district ?? ""}</p>
          <p><span className="font-semibold">Country:</span> {patient?.country ?? ""}</p>
        </div>
      </div>

      <table className="mb-3 w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-400 uppercase tracking-wide text-slate-500">
            <th className="py-2 font-medium">SL</th>
            <th className="py-2 font-medium">Service</th>
            <th className="py-2 text-right font-medium">Rate</th>
            <th className="py-2 text-right font-medium">Qty</th>
            <th className="py-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((it, idx) => (
            <tr key={it.id} className="border-b border-slate-100">
              <td className="py-1.5">{idx + 1}</td>
              <td className="py-1.5">{it.description}</td>
              <td className="py-1.5 text-right">{money(it.unitPrice)}</td>
              <td className="py-1.5 text-right">{it.quantity}</td>
              <td className="py-1.5 text-right">{money(it.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mb-6 text-xs"><span className="font-semibold">In Word:</span> {amountInWords(bill.netPayable)}</p>

      <div className="flex items-start justify-between">
        <div>
          <span className={`inline-block rounded-full border-2 px-6 py-1.5 text-sm font-bold tracking-widest ${STAMP_TONE[bill.status] ?? "border-slate-400 text-slate-500"}`}>
            {PAYMENT_STATUS_LABEL[bill.status] ?? bill.status.toUpperCase()}
          </span>
        </div>
        <div className="w-64 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Sub Total :</span><span>{money(bill.subTotal)}</span></div>
          {bill.discount > 0 && (
            <div className="flex justify-between"><span className="text-slate-500">Discount :</span><span>{money(bill.discount)}</span></div>
          )}
          <div className="flex justify-between border-t border-slate-300 pt-1 font-semibold"><span>Total :</span><span>{money(bill.netPayable)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Cash Received :</span><span>{money(bill.cashReceived)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Change :</span><span>{money(bill.changeAmount)}</span></div>
        </div>
      </div>

      <p className="mt-16 text-xs text-slate-500">User : {bill.billedByName ?? ""}</p>

      {INVOICE_FOOTER_TEXT && (
        <p className="mt-10 text-center text-[10px] text-slate-400">{INVOICE_FOOTER_TEXT}</p>
      )}
    </InvoiceSheet>
  );
}
