import { useQuery } from "@tanstack/react-query";
import { ModuleGrid } from "@/components/dashboard/ModuleGrid";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

interface Health {
  status: string;
  service: string;
}

/** Post-login landing page: the module launcher, plus a small connectivity indicator. */
export function DashboardPage() {
  const name = useAuthStore((s) => s.user?.fullName || s.user?.username);

  const { data, isError } = useQuery({
    queryKey: ["health"],
    queryFn: async () => (await api.get<{ data: Health }>("/health")).data.data,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">
          {name ? `Welcome back, ${name}` : "Welcome"}
        </h2>
        <p className="text-sm text-slate-500">Select a module to get started</p>
      </div>

      <ModuleGrid />

      <div className="flex items-center gap-2 pt-2 text-xs text-slate-400">
        <span
          className={`h-1.5 w-1.5 rounded-full ${isError ? "bg-red-500" : data ? "bg-green-500" : "bg-slate-300"}`}
        />
        {isError ? "Backend unreachable" : data ? "Connected" : "Checking connection…"}
      </div>
    </div>
  );
}
