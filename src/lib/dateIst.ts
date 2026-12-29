export const IST_TIMEZONE = 'Asia/Kolkata';

export interface IstClockSnapshot {
  dateIso: string; // YYYY-MM-DD in Asia/Kolkata
  timeDisplay: string; // e.g. 09:30:14 PM
  time24: string; // e.g. 21:30
  weekday: string; // e.g. Friday
  formattedDate: string; // e.g. 1 January 2027
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  dayOf2027: number | null; // 1..365 if in 2027
  daysLeftIn2027: number | null; // 364..0 if in 2027
  birthdayCountdownDays: number;
  isBirthdayToday: boolean;
}

export function getIstParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: string;
} {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'long',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour === '24' ? '0' : map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
    weekday: map.weekday,
  };
}

export function formatIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86_400_000);
}

export function getIstSnapshot(now: Date = new Date(), birthdayMmDd = '10-03'): IstClockSnapshot {
  const p = getIstParts(now);
  const dateIso = formatIsoDate(p.year, p.month, p.day);
  const timeDisplay = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);

  const time24 = `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  let dayOf2027: number | null = null;
  let daysLeftIn2027: number | null = null;
  if (p.year === 2027) {
    dayOf2027 = diffDaysIso('2027-01-01', dateIso) + 1;
    daysLeftIn2027 = 365 - dayOf2027;
  }

  const [bMonth, bDay] = birthdayMmDd.split('-').map(Number);
  const targetMonth = bMonth || 10;
  const targetDay = bDay || 3;
  let nextBirthdayIso = formatIsoDate(p.year, targetMonth, targetDay);
  if (diffDaysIso(dateIso, nextBirthdayIso) < 0) {
    nextBirthdayIso = formatIsoDate(p.year + 1, targetMonth, targetDay);
  }
  const birthdayCountdownDays = diffDaysIso(dateIso, nextBirthdayIso);
  const isBirthdayToday = p.month === targetMonth && p.day === targetDay;

  return {
    dateIso,
    timeDisplay,
    time24,
    weekday: p.weekday,
    formattedDate,
    year: p.year,
    month: p.month,
    day: p.day,
    dayOf2027,
    daysLeftIn2027,
    birthdayCountdownDays,
    isBirthdayToday,
  };
}
