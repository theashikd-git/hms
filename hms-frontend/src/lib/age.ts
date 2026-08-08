// File: hms-frontend/src/lib/age.ts

/** Calculates whole years/months/days elapsed between a date of birth and today. */
export function calculateAge(dob: string): { years: number; months: number; days: number } | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;

  const today = new Date();
  let years = today.getFullYear() - birth.getFullYear();
  let months = today.getMonth() - birth.getMonth();
  let days = today.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const daysInPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    days += daysInPrevMonth;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return null; // DOB in the future - ignore

  return { years, months, days };
}

/**
 * Human-readable age label for printouts (e.g. the A4 invoice), e.g.
 * "1 year 7 months 25 days". Prefers a live calculation from dateOfBirth
 * (matches what the patient's actual current age is); falls back to the
 * years/months/days captured at registration time when there's no DOB on
 * file (some patients are registered with age-at-registration only).
 */
export function formatAge(
  dateOfBirth?: string | null,
  ageYears?: string | number | null,
  ageMonths?: string | number | null,
  ageDays?: string | number | null,
): string {
  const calc = dateOfBirth ? calculateAge(dateOfBirth) : null;
  const years = calc ? calc.years : Number(ageYears) || 0;
  const months = calc ? calc.months : Number(ageMonths) || 0;
  const days = calc ? calc.days : Number(ageDays) || 0;

  const parts: string[] = [];
  if (years) parts.push(`${years} year${years === 1 ? "" : "s"}`);
  if (months) parts.push(`${months} month${months === 1 ? "" : "s"}`);
  if (days || parts.length === 0) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  return parts.join(" ");
}