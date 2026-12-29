import { formatIsoDate, parseIsoDate } from './dateIst';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/**
 * 2027 is a non-leap year (365 days).
 * 2027-01-01 is Friday (UTC weekday index 5), February 2027 has 28 days.
 */
export function getDaysInMonth(year: number, month1to12: number): number {
  return new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
}

export function getWeekdayIndex(isoDate: string): number {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return 0;
  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
}

export function getWeekdayName(isoDate: string): string {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return names[getWeekdayIndex(isoDate)] ?? '';
}

export function formatHumanDate(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  const monthName = MONTH_NAMES[parsed.month - 1] ?? '';
  return `${parsed.day} ${monthName} ${parsed.year}`;
}

export function addDaysIso(isoDate: string, delta: number): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  const d = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + delta));
  return formatIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function getMonthGridCells(year: number, month1to12: number): Array<string | null> {
  const totalDays = getDaysInMonth(year, month1to12);
  const firstIso = formatIsoDate(year, month1to12, 1);
  const leadingBlanks = getWeekdayIndex(firstIso); // Sun=0 .. Fri=5 .. Sat=6

  const cells: Array<string | null> = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= totalDays; day++) {
    cells.push(formatIsoDate(year, month1to12, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function getWeekDatesAround(isoDate: string): string[] {
  const idx = getWeekdayIndex(isoDate); // 0 (Sun) .. 6 (Sat)
  const sundayIso = addDaysIso(isoDate, -idx);
  return Array.from({ length: 7 }, (_, i) => addDaysIso(sundayIso, i));
}

export function getAll2027Dates(): string[] {
  const dates: string[] = [];
  for (let m = 1; m <= 12; m++) {
    const days = getDaysInMonth(2027, m);
    for (let d = 1; d <= days; d++) {
      dates.push(formatIsoDate(2027, m, d));
    }
  }
  return dates;
}
