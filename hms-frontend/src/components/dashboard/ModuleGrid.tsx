import { MODULES } from "@/config/modules";
import { useAuthStore } from "@/store/auth";
import { ModuleTile } from "./ModuleTile";

/**
 * The post-login module launcher. Every module from the hospital's reference
 * dashboard is shown; only modules whose UI has actually shipped are
 * clickable (status: "active" in config/modules.ts) - everything else
 * renders disabled with a lock so the layout is complete without faking
 * functionality that doesn't exist yet.
 *
 * Role filtering matches Sidebar.tsx's NAV exactly (per explicit user
 * report: the sidebar restricted modules by role but the dashboard tiles
 * didn't, so a restricted user could open a module here that the sidebar
 * correctly hid for them).
 */
export function ModuleGrid() {
  const { hasRole, user } = useAuthStore();
  const visible = MODULES.filter((m) => !m.roles || !user || m.roles.some((r) => hasRole(r)));

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {visible.map((m) => (
        <ModuleTile key={m.id} module={m} />
      ))}
    </div>
  );
}
