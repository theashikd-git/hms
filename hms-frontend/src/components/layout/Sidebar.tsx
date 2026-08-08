import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Settings2, ClipboardList, UserPlus, Stethoscope,
  Microscope, Wallet, Info, ChevronLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[]; // when set, only these roles see the item
}

// Per explicit user request: only these 8 modules stay in the app -
// Admission, Nursing Station, Doctor's Dashboard, and Maternity were
// removed (nav, dashboard tiles, routes, and their pages/api clients).
// FRONT_DESK/CALL_CENTER (V23) are the new narrower roles - Front Desk
// covers Registration/OPD/Diagnostics, Call Center covers Appointment only.
// RECEPTIONIST (the older, broader role) keeps Registration/OPD/Diagnostics
// for any users already assigned to it, but per explicit user request no
// longer sees Appointment (V28 also revokes APPOINTMENT_MANAGE from it on
// the backend, so this isn't just a cosmetic hide).
const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin", label: "Admin", icon: Settings2, roles: ["SUPER_ADMIN", "ADMIN"] },
  { to: "/patients/new", label: "Registration", icon: UserPlus, roles: ["ADMIN", "RECEPTIONIST", "FRONT_DESK"] },
  { to: "/appointments", label: "Appointment", icon: ClipboardList, roles: ["ADMIN", "DOCTOR", "CALL_CENTER"] },
  { to: "/opd", label: "OPD", icon: Stethoscope, roles: ["ADMIN", "DOCTOR", "RECEPTIONIST", "FRONT_DESK"] },
  { to: "/diagnostics", label: "Diagnostics", icon: Microscope, roles: ["ADMIN", "DOCTOR", "RECEPTIONIST", "FRONT_DESK"] },
  { to: "/billing", label: "Billing & Account", icon: Wallet, roles: ["ADMIN"] },
  { to: "/information", label: "Information", icon: Info },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { hasRole, user } = useAuthStore();

  const visible = NAV.filter(
    (item) => !item.roles || !user || item.roles.some((r) => hasRole(r))
  );

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-r border-slate-200 bg-white transition-all dark:border-slate-800 dark:bg-slate-900",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-4 dark:border-slate-800">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">
          H
        </div>
        {!collapsed && <span className="truncate font-semibold">HMS</span>}
        <button
          onClick={onToggle}
          className="ml-auto rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Toggle sidebar"
        >
          <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-2">
        {visible.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              )
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
