// File: hms-frontend/src/components/opd/OpdLayout.tsx
import { NavLink, Outlet } from "react-router-dom";
import {
  User, Calculator, Unlock, Lock, ClipboardList, RotateCcw, LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";

const MENU = [
  { to: "/opd", label: "Patient Info", icon: User, end: true },
  { to: "/opd/cash-count", label: "Cash Count", icon: Calculator },
  { to: "/opd/open-register", label: "Open Cash Register", icon: Unlock },
  { to: "/opd/close-register", label: "Close Cash Register", icon: Lock },
  { to: "/opd/daily-summary", label: "Daily Summary", icon: ClipboardList },
  { to: "/opd/refund", label: "Refund", icon: RotateCcw },
];

/**
 * Module shell for OPD (Outdoor) Billing: its own top bar ("OUTDOOR" tab)
 * and left sidebar menu, distinct from the app-wide Header/Sidebar
 * (AppLayout) that every other module sits inside. This shell's own tab bar
 * + menu need the same print:hidden treatment AppLayout's Sidebar/Header
 * got - otherwise every OPD bill/invoice printout (Bill Confirmed screen,
 * Daily Summary per-row print) leaks this "OUTDOOR" nav onto the page too.
 */
export function OpdLayout() {
  const { clear } = useAuthStore();

  return (
    <div className="flex h-full flex-col print:block">
      <div className="mb-4 flex items-center gap-4 border-b border-slate-200 pb-3 dark:border-slate-800 print:hidden">
        <span className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white">OUTDOOR</span>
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

        <div className="flex-1 overflow-y-auto pb-6 print:overflow-visible print:p-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
