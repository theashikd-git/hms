// File: hms-frontend/src/components/shared/AdminTabs.tsx
import { Link, useLocation } from "react-router-dom";

// Doctor Setup (availability/schedules) stays in the Appointment section's
// own tabs - but Doctor create/edit (including fees) lives here per
// explicit user request; the Appointment section's Doctors list keeps
// browsing/Setups/Schedule links only, no "New Doctor" option.
const TABS = [
  { to: "/admin", label: "Users" },
  { to: "/admin/departments", label: "Departments" },
  { to: "/admin/doctors", label: "Doctors" },
  { to: "/admin/tests", label: "Tests" },
  { to: "/admin/refunds", label: "Refund" },
  { to: "/admin/activity-log", label: "Activity Log" },
];

/** In-module tabs for the Admin section, matching the New Patient/Search Patient pill-tab pattern. */
export function AdminTabs() {
  const { pathname } = useLocation();
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {TABS.map((tab) => {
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
