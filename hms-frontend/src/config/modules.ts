import {
  Settings2, ClipboardList, UserPlus, Stethoscope, Info,
  Microscope, Wallet,
  type LucideIcon,
} from "lucide-react";

export type ModuleStatus = "active" | "soon";

export interface ModuleDef {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string; // tailwind color token, e.g. "orange"
  route: string;
  /** When set, only these roles see the tile as enabled - same list as the matching Sidebar.tsx NAV entry. Undefined = visible to any authenticated user once active. */
  roles?: string[];
  status: ModuleStatus;
}

/**
 * The module launcher. Per explicit user request ("from the dashboard
 * remove all the inactive module"), every `status: "soon"` placeholder
 * tile (Emergency, Radiotherapy, Accounts Report, OT, CSSD, Dialysis, Day
 * Care, Dental, Inventory, Pathology, Pharmacy, Linen & Laundry, HRM, MRD,
 * Food & Beverage, Fixed Assets, File Archive) was removed - only the 7
 * active modules remain (Dashboard itself isn't a tile). ModuleStatus/the
 * "soon" disabled-tile rendering in ModuleTile.tsx is left in place in
 * case a future module is added before its backend is ready.
 *
 * `roles` mirrors Sidebar.tsx's NAV role lists exactly (per explicit user
 * report: the sidebar's role restrictions weren't matched here, so a
 * Front Desk/Call Center/etc. user could open a module tile from the
 * Dashboard that the sidebar correctly hides for them) - keep these two
 * lists in sync whenever a role or module changes.
 */
export const MODULES: ModuleDef[] = [
  { id: "admin",        label: "Admin",                icon: Settings2,      color: "orange", route: "/admin",         roles: ["SUPER_ADMIN", "ADMIN"],                              status: "active" },
  { id: "appointment",  label: "Appointment",           icon: ClipboardList, color: "slate",  route: "/appointments",  roles: ["ADMIN", "DOCTOR", "CALL_CENTER"],                    status: "active" },
  { id: "registration", label: "Registration",          icon: UserPlus,      color: "blue",   route: "/patients/new",  roles: ["ADMIN", "RECEPTIONIST", "FRONT_DESK"],               status: "active" },
  { id: "opd",          label: "OPD",                   icon: Stethoscope,   color: "slate",  route: "/opd",           roles: ["ADMIN", "DOCTOR", "RECEPTIONIST", "FRONT_DESK"],     status: "active" },
  { id: "information",  label: "Information",           icon: Info,          color: "teal",   route: "/information",                                                                  status: "active" },
  { id: "diagnostic",   label: "Diagnostic & Imaging",  icon: Microscope,    color: "blue",   route: "/diagnostics",   roles: ["ADMIN", "DOCTOR", "RECEPTIONIST", "FRONT_DESK"],     status: "active" },
  { id: "billing",      label: "Billing & Account",     icon: Wallet,        color: "amber",  route: "/billing",       roles: ["ADMIN"],                                             status: "active" },
];
