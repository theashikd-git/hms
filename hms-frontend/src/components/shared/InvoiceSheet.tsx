// File: hms-frontend/src/components/shared/InvoiceSheet.tsx
import type { ReactNode } from "react";

/**
 * A4-sized printable invoice sheet - for full bill printouts (OPD/
 * Diagnostics) that need a header, patient details, an itemized table and
 * totals, which don't fit PrintCard's compact slip format (that one's for
 * Registration/Appointment-style identity cards). Hidden on screen, shown
 * only when printing. The @page rule sets the paper size explicitly so the
 * browser's print dialog defaults to A4 instead of whatever the OS/printer
 * last used.
 *
 * Sizing note: @page's own `margin: 15mm` already reserves 15mm on every
 * edge, so the printable area inside the page is 210mm - 30mm = 180mm wide,
 * not the full 210mm. The content div previously forced a literal
 * `w-[210mm]` (plus its own padding on top of that) - wider than the
 * printable area - which pushed the right edge off the page and forced
 * enough overflow to spill onto a near-empty 2nd page. `w-full` (bounded by
 * the page's own margin) fixes both; dropping the forced `min-h-[297mm]`
 * lets a short bill end after its own content instead of always reserving
 * a full page's height.
 */
export function InvoiceSheet({ children }: { children: ReactNode }) {
  return (
    <div className="hidden print:block">
      <style>{"@page { size: A4; margin: 15mm; }"}</style>
      <div className="w-full text-sm text-black">
        {children}
      </div>
    </div>
  );
}
