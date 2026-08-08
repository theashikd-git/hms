// File: hms-frontend/src/lib/numberToWords.ts
// "In Word: ..." line on the A4 invoice - converts a Taka amount to English
// words using the Bangladeshi/Indian numbering system (Crore/Lakh/Thousand
// rather than Million/Billion), since that's the convention local invoices
// use even when the words themselves are English.

const ONES = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return TENS[tens] + (ones ? ` ${ONES[ones]}` : "");
}

function threeDigitWords(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundreds) parts.push(`${ONES[hundreds]} Hundred`);
  if (rest) parts.push(twoDigitWords(rest));
  return parts.join(" ");
}

/** Whole non-negative integer -> English words, Crore/Lakh/Thousand grouping. */
export function numberToWords(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "Zero";

  const crore = Math.floor(n / 1_00_00_000); n %= 1_00_00_000;
  const lakh = Math.floor(n / 1_00_000); n %= 1_00_000;
  const thousand = Math.floor(n / 1_000); n %= 1_000;
  const hundred = n;

  const parts: string[] = [];
  if (crore) parts.push(`${numberToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (hundred) parts.push(threeDigitWords(hundred));
  return parts.join(" ");
}

/** "Eight Hundred Taka Only" / "One Thousand Fifty Taka and Fifty Poisha Only". */
export function amountInWords(value: number): string {
  const whole = Math.floor(value + 1e-6);
  const poisha = Math.round((value - whole) * 100);
  let words = `${numberToWords(whole)} Taka`;
  if (poisha > 0) words += ` and ${numberToWords(poisha)} Poisha`;
  return `${words} Only`;
}
