// File: hms-frontend/src/lib/errors.ts
import { isAxiosError } from "axios";

/**
 * Turns an API failure into a message the user can act on. Prefers the
 * backend's real error message (GlobalExceptionHandler includes the root
 * cause) over a generic "something went wrong" string - the generic message
 * was undebuggable from the UI and looked identical whether the backend was
 * down, a field was missing, or the DB rejected the write.
 */
export function describeApiError(error: unknown, fallback = "Something went wrong."): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return "Couldn't reach the backend - check that it's running (see RUNBOOK-LOCAL.md).";
    }
    const backendMessage = error.response.data?.message;
    if (backendMessage) return backendMessage as string;
    return `Request failed (HTTP ${error.response.status}).`;
  }
  return fallback;
}
