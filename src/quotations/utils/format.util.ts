const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Formats a number with comma thousands separators, e.g. 4000000 → "4,000,000".
 * Works correctly on both JS numbers and TypeORM decimal strings.
 */
export function formatAmount(value: number | string): string {
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/**
 * "2025-10-16" → "October 16, 2025"
 * Used in the header of every branded Word quote.
 */
export function formatLongDate(isoDate: string | Date): string {
  const date = typeof isoDate === 'string'
    ? new Date(`${isoDate}T00:00:00Z`)
    : isoDate;
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}

/**
 * "2025-10-31" → "31 Oct 25"
 * Used next to the "Delivery:" label in the translation/interpretation templates.
 */
export function formatShortDate(isoDate: string | Date): string {
  const date = typeof isoDate === 'string'
    ? new Date(`${isoDate}T00:00:00Z`)
    : isoDate;
  return `${date.getUTCDate()} ${MONTHS_SHORT[date.getUTCMonth()]} ${String(date.getUTCFullYear()).slice(-2)}`;
}
