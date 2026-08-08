// File: hms-frontend/src/components/shared/BillingTabs.tsx
import { Link, useLocation } from "react-router-dom";

const TABS = [
  { to: "/billing", label: "Cash Handovers" },
  { to: "/billing/report", label: "Report" },
];

/** In-module tabs for the Billing & Account section - same pill-tab pattern as AdminTabs. */
export function BillingTabs() {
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
