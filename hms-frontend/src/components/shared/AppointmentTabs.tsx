// File: hms-frontend/src/components/shared/AppointmentTabs.tsx
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/auth";

// Doctors / Doctor Setup manage doctors & schedules - Admin only. Staff
// (Receptionist/Doctor) only get Appointments/Reports/Schedule Summary.
const TABS = [
  { to: "/appointments/doctors", label: "Doctors", roles: ["ADMIN", "SUPER_ADMIN"] },
  { to: "/appointments/setup", label: "Doctor Setup", roles: ["ADMIN", "SUPER_ADMIN"] },
  { to: "/appointments", label: "Appointments" },
  { to: "/appointments/reports", label: "Reports" },
  { to: "/appointments/schedule-summary", label: "Schedule Summary" },
];

/** In-module tabs for the Appointment section - Home/Logout are already in the global header. */
export function AppointmentTabs() {
  const { pathname } = useLocation();
  const { hasRole } = useAuthStore();
  const visible = TABS.filter((tab) => !tab.roles || tab.roles.some((r) => hasRole(r)));
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {visible.map((tab) => {
        const active = pathname === tab.to;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={
              active
                ? "rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white"
                : "rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
