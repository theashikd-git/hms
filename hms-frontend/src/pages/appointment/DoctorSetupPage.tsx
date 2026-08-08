// File: hms-frontend/src/pages/DoctorSetupPage.tsx
import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppointmentTabs } from "@/components/shared/AppointmentTabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { describeApiError } from "@/lib/errors";
import {
  listDoctors,
  listAvailability,
  createAvailability,
  updateAvailability,
  setAvailabilityActive,
  deleteAvailability,
  type AvailabilityRow,
} from "@/api/appointments";
import { useAuthStore } from "@/store/auth";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// A window with no restriction on end vs. start (per explicit user request)
// can span past midnight, e.g. 22:00-06:00 - wrap the difference into
// 0-1440 minutes so an overnight shift still shows its real slot count
// instead of 0.
function slotCount(start: string, end: string, rangeMinutes: number): number {
  if (!rangeMinutes || !start || !end) return 0;
  const diff = ((toMinutes(end) - toMinutes(start)) % 1440 + 1440) % 1440;
  return Math.floor(diff / rangeMinutes);
}

/** Screen 2: Doctor Setup - create/edit a doctor's weekly availability. Admin only. */
export function DoctorSetupPage() {
  const hasRole = useAuthStore((s) => s.hasRole);
  const isAdmin = hasRole("ADMIN") || hasRole("SUPER_ADMIN");
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();

  const doctorId = params.get("doctorId") ?? "";
  const [day, setDay] = useState("0");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [slotRange, setSlotRange] = useState("5");
  const [allDaysExceptFriday, setAllDaysExceptFriday] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDay, setEditDay] = useState("0");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editRange, setEditRange] = useState("");

  const { data: doctors } = useQuery({ queryKey: ["doctors"], queryFn: listDoctors });
  const selectedDoctor = doctors?.find((d) => d.id === doctorId) ?? null;

  const scheduleQueryKey = ["doctor-availability", doctorId];
  const { data: schedules, isLoading: schedulesLoading, isError: schedulesError, error: schedulesErrorObj } = useQuery({
    queryKey: scheduleQueryKey,
    queryFn: () => listAvailability(doctorId),
    enabled: !!doctorId,
  });

  function setDoctor(id: string) {
    setParams(id ? { doctorId: id } : {});
  }

  const createMutation = useMutation({
    mutationFn: () =>
      createAvailability({
        doctorId,
        dayOfWeek: day,
        startTime,
        endTime,
        slotRangeMinutes: slotRange,
        applyToAllDaysExceptFriday: String(allDaysExceptFriday),
      }),
    onSuccess: (rows) => {
      setMessage({ tone: "success", text: `Created ${rows.length} schedule${rows.length === 1 ? "" : "s"}.` });
      queryClient.invalidateQueries({ queryKey: scheduleQueryKey });
    },
    onError: (error) => setMessage({ tone: "error", text: describeApiError(error, "Couldn't create the schedule.") }),
  });

  const updateMutation = useMutation({
    mutationFn: (id: string) =>
      updateAvailability(id, { dayOfWeek: editDay, startTime: editStart, endTime: editEnd, slotRangeMinutes: editRange }),
    onSuccess: () => {
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: scheduleQueryKey });
    },
    onError: (error) => setMessage({ tone: "error", text: describeApiError(error, "Couldn't update the schedule.") }),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setAvailabilityActive(id, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: scheduleQueryKey }),
    onError: (error) => setMessage({ tone: "error", text: describeApiError(error, "Couldn't update the schedule.") }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAvailability(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: scheduleQueryKey }),
    onError: (error) => setMessage({ tone: "error", text: describeApiError(error, "Couldn't delete the schedule.") }),
  });

  function handleCreate() {
    setMessage(null);
    if (!doctorId) {
      setMessage({ tone: "error", text: "Pick a doctor first." });
      return;
    }
    createMutation.mutate();
  }

  function startEdit(row: AvailabilityRow) {
    setEditingId(row.id);
    setEditDay(String(row.dayOfWeek));
    setEditStart(row.startTime.slice(0, 5));
    setEditEnd(row.endTime.slice(0, 5));
    setEditRange(String(row.slotRangeMinutes));
  }

  if (!isAdmin) return <Navigate to="/appointments" replace />;

  return (
    <div>
      <AppointmentTabs />
      <h2 className="mb-4 text-2xl font-semibold">Doctor Setup</h2>

      {message && (
        <p className={`mb-4 text-sm ${message.tone === "error" ? "text-red-600" : "text-green-600"}`}>{message.text}</p>
      )}

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: create form */}
        <Card>
          <CardContent className="space-y-4 p-5">
            <h3 className="text-sm font-semibold text-slate-500">New Schedule</h3>
            <div>
              <Label>Doctor</Label>
              <Select value={doctorId} onChange={(e) => setDoctor(e.target.value)}>
                <option value="">Select…</option>
                {(doctors ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.fullName}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Day</Label>
              <Select value={day} onChange={(e) => setDay(e.target.value)} disabled={allDaysExceptFriday}>
                {DAYS.map((label, value) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start</Label>
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div>
                <Label>End</Label>
                <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Slot Range (minutes)</Label>
              <Input type="number" min={1} value={slotRange} onChange={(e) => setSlotRange(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allDaysExceptFriday}
                onChange={(e) => setAllDaysExceptFriday(e.target.checked)}
              />
              All Days Except Friday
            </label>
            <Button onClick={handleCreate} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create"}
            </Button>
          </CardContent>
        </Card>

        {/* Right: read-only doctor summary */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-500">Doctor Info</h3>
            {selectedDoctor ? (
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-400">Name</dt><dd>{selectedDoctor.fullName}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Designation</dt><dd>{selectedDoctor.designation ?? ""}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Department</dt><dd>{selectedDoctor.departmentName ?? ""}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Speciality</dt><dd>{selectedDoctor.specialtyName ?? ""}</dd></div>
              </dl>
            ) : (
              <p className="text-sm text-slate-400">Pick a doctor to see their details.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom: schedule table */}
      {doctorId && (
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-500">Schedules</h3>
            {schedulesLoading && <p className="text-sm text-slate-400">Loading…</p>}
            {schedulesError && <p className="text-sm text-red-600">{describeApiError(schedulesErrorObj, "Couldn't load schedules.")}</p>}
            {!schedulesLoading && !schedulesError && (schedules ?? []).length === 0 && (
              <p className="text-sm text-slate-400">No schedules yet - create one above.</p>
            )}
            {!schedulesLoading && !schedulesError && (schedules ?? []).length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Day</th>
                      <th className="px-4 py-3 font-medium">Start</th>
                      <th className="px-4 py-3 font-medium">End</th>
                      <th className="px-4 py-3 font-medium">Slots</th>
                      <th className="px-4 py-3 font-medium">Slot Range</th>
                      <th className="px-4 py-3 font-medium">Active</th>
                      <th className="px-4 py-3 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(schedules ?? []).map((row) =>
                      editingId === row.id ? (
                        <tr key={row.id} className="bg-slate-50 dark:bg-slate-900/50">
                          <td className="px-4 py-2">
                            <Select value={editDay} onChange={(e) => setEditDay(e.target.value)}>
                              {DAYS.map((label, value) => <option key={value} value={value}>{label}</option>)}
                            </Select>
                          </td>
                          <td className="px-4 py-2"><Input type="time" value={editStart} onChange={(e) => setEditStart(e.target.value)} /></td>
                          <td className="px-4 py-2"><Input type="time" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} /></td>
                          <td className="px-4 py-2 text-slate-400">{slotCount(editStart, editEnd, Number(editRange))}</td>
                          <td className="px-4 py-2"><Input type="number" min={1} value={editRange} onChange={(e) => setEditRange(e.target.value)} /></td>
                          <td className="px-4 py-2 text-slate-400"></td>
                          <td className="px-4 py-2">
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => updateMutation.mutate(row.id)} disabled={updateMutation.isPending}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                          <td className="px-4 py-3">{DAYS[row.dayOfWeek] ?? row.dayOfWeek}</td>
                          <td className="px-4 py-3">{row.startTime.slice(0, 5)}</td>
                          <td className="px-4 py-3">{row.endTime.slice(0, 5)}</td>
                          <td className="px-4 py-3">{slotCount(row.startTime.slice(0, 5), row.endTime.slice(0, 5), row.slotRangeMinutes)}</td>
                          <td className="px-4 py-3">{row.slotRangeMinutes} min</td>
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={row.active}
                              onChange={(e) => toggleActiveMutation.mutate({ id: row.id, active: e.target.checked })}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-3">
                              <button className="text-xs font-medium text-brand-600 hover:underline" onClick={() => startEdit(row)}>Edit</button>
                              <button
                                className="text-xs font-medium text-red-600 hover:underline"
                                onClick={() => confirm("Delete this schedule?") && deleteMutation.mutate(row.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
