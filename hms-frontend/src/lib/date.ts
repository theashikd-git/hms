// File: hms-frontend/src/lib/date.ts

/**
 * Local YYYY-MM-DD for "today" - deliberately NOT `new Date().toISOString().slice(0,10)`.
 * toISOString() converts to UTC first, which rolls the date back a day for any
 * timezone ahead of UTC (e.g. Bangladesh, UTC+6) whenever local time is past
 * midnight but UTC time is still on the previous day. getFullYear/getMonth/getDate
 * are local-time getters, so this always matches the browser's actual local date.
 */
export function todayIso(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Start/end of a local calendar day (from a "YYYY-MM-DD" <input type="date">
 * value), as a UTC instant the backend can compare against - for date-range
 * search filters (e.g. Search Patient's From/To). Same bug class todayIso()
 * above already guards against: naively appending "Z" to the date string
 * (`"${date}T00:00:00Z"`) treats the local calendar date as if it were
 * already UTC, silently shifting the window by the timezone offset (e.g. 6
 * hours for Bangladesh/UTC+6) and missing records registered near midnight
 * local time. `new Date("YYYY-MM-DDTHH:mm:ss")` with no zone suffix is
 * parsed as LOCAL time per spec, so converting that to ISO gives the
 * correct UTC instant.
 */
export function startOfDayIso(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toISOString();
}

export function endOfDayIso(dateStr: string): string {
  return new Date(`${dateStr}T23:59:59.999`).toISOString();
}
