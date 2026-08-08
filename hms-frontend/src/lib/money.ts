// File: hms-frontend/src/lib/money.ts

/** Fixed 2-decimal display for BigDecimal-backed amounts coming back from the billing API. */
export function money(value: number | null | undefined): string {
  if (value == null) return "";
  return value.toFixed(2);
}
