// File: hms-frontend/src/components/diagnostics/DiagLayout.tsx
import { NavLink, Outlet } from "react-router-dom";
import {
  User, Calculator, Unlock, Lock, ClipboardList, RotateCcw, LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";

const MENU = [
  { to: "/diagnostics", label: "Patient Info", icon: User, end: true },
  { to: "/diagnostics/cash-count", label: "Cash Count", icon: Calculator },
  { to: "/diagnostics/open-register", label: "Open Cash Register", icon: Unlock },
  { to: "/diagnostics/close-register", label: "Close Cash Register", icon: Lock },
  { to: "/diagnostics/daily-summary", label: "Daily Summary", icon: ClipboardList },
  { to: "/diagnostics/refund", label: "Refund", icon: RotateCcw },
];

/**
 * Module shell for Diagnostics Billing: structural mirror of OpdLayout
 * ("DIAGNOSTICS" tab instead of "OUTDOOR"), its own top bar and left
 * sidebar menu, distinct from the app-wide Header/Sidebar (AppLayout).
 * No refund-approval link here - like OPD, approval lives in Admin
 * ("Refund, Diagnostics" tab). Same print:hidden treatment as OpdLayout -
 * without it this module's own nav leaks onto every Diagnostics bill
 * printout.
 */
export function DiagLayout() {
  const { clear } = useAuthStore();

  return (
    <div className="flex h-full flex-col print:block">
      <div className="mb-4 flex items-center gap-4 border-b border-slate-200 pb-3 dark:border-slate-800 print:hidden">
        <span className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white">DIAGNOSTICS</span>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden print:block">
        <aside className="w-56 shrink-0 space-y-1 print:hidden">
          {MENU.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={clear}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Log Out
          </button>
        </aside>

        <div className="flex-1 overflow-y-auto pb-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
