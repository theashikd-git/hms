// File: hms-frontend/src/components/shared/PrintCard.tsx
import type { ReactNode } from "react";

/**
 * Standard printable slip used everywhere the app has a Print/PDF option
 * (Registration Card, Appointment booking slip, Appointment Report,
 * OPD/Diagnostics bill) - per explicit user request: printing should only
 * ever produce a small patient-specific card, never the whole screen.
 * Hidden on screen (`hidden`), shown only under the print media query
 * (`print:block`) - pair with AppLayout's chrome (Sidebar/Header) being
 * print:hidden so nothing else bleeds into the printed page.
 */
export function PrintCard({ children }: { children: ReactNode }) {
  return (
    <div className="hidden print:block">
      <div className="w-80 rounded-lg border p-4 text-sm">
        {children}
      </div>
    </div>
  );
}
