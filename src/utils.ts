import type { Recurrence } from './types';

/**
 * The app runs in US Central Time (America/Chicago), which covers both
 * CST (UTC-6) and CDT (UTC-5) automatically via the IANA timezone name.
 * All "today / now / overdue" calculations are resolved against this zone
 * regardless of the visitor's browser timezone.
 */
const TZ = 'America/Chicago';

/** Pad a number to 2 digits. */
export function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** CST calendar/time parts (0-indexed month) for a given UTC timestamp. */
function cstParts(ts: number = Date.now()) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(new Date(ts));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  return {
    year: Number(get('year')),
    month: Number(get('month')) - 1,
    day: Number(get('day')),
    hour: Number(get('hour')) % 24,
    minute: Number(get('minute')),
    second: Number(get('second')),
  };
}

/** UTC offset (ms) of America/Chicago at a given UTC timestamp. */
function cstOffsetMs(ts: number): number {
  const p = cstParts(ts);
  const reconstructed = Date.UTC(p.year, p.month, p.day, p.hour, p.minute, p.second);
  return reconstructed - ts;
}

/**
 * Real UTC timestamp for a date+time interpreted as Central Time.
 * Iterates once to stay correct across a DST transition at the target moment.
 */
function cstTimestamp(y: number, mo: number, d: number, h: number, mi: number, s: number): number {
  const ref = Date.UTC(y, mo, d, h, mi, s);
  const t1 = ref - cstOffsetMs(ref);
  return ref - cstOffsetMs(t1);
}

/** "Now" in Central Time — a Date whose local-field accessors return CST values. */
export function cstNow(): Date {
  const p = cstParts();
  return new Date(p.year, p.month, p.day, p.hour, p.minute, p.second);
}

/** Local yyyy-mm-dd for a Date. */
export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse yyyy-mm-dd into a local Date at midnight. */
export function fromDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Today's date string in Central Time. */
export function todayStr(): string {
  const p = cstParts();
  return `${p.year}-${pad(p.month + 1)}-${pad(p.day)}`;
}

/** Combine a date string and optional time string into a JS Date (interpreted as CST). */
export function dueDateTime(dateStr: string | null, timeStr: string | null): Date | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const hh = timeStr ? Number(timeStr.split(':')[0]) : 23;
  const mm = timeStr ? Number(timeStr.split(':')[1]) : 59;
  return new Date(cstTimestamp(y, m - 1, d, hh, mm, 0));
}

/** True if the task is past due (and not completed), resolved against Central Time. */
export function isOverdue(dateStr: string | null, timeStr: string | null, completed: boolean): boolean {
  if (completed || !dateStr) return false;
  const due = dueDateTime(dateStr, timeStr);
  return due !== null && due.getTime() < Date.now();
}

/** Friendly relative label, e.g. "Today", "Tomorrow", "Yesterday", "Mon, Jun 3". */
export function relativeDateLabel(dateStr: string | null): string {
  if (!dateStr) return 'No date';
  const today = cstNow();
  today.setHours(0, 0, 0, 0);
  const target = fromDateStr(dateStr);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) return target.toLocaleDateString(undefined, { weekday: 'long' });
  if (diffDays < 0 && diffDays > -7) return target.toLocaleDateString(undefined, { weekday: 'long' });

  return target.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: target.getFullYear() !== today.getFullYear() ? 'numeric' : undefined });
}

/** Format time like "2:30 PM". */
export function formatTime(timeStr: string | null): string {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const ampm = h < 12 ? 'AM' : 'PM';
  const hh = h % 12 || 12;
  return `${hh}:${pad(m)} ${ampm}`;
}

/** Advance a date string by a recurrence interval. */
export function advanceRecurrence(dateStr: string, recurrence: Recurrence): string {
  const d = fromDateStr(dateStr);
  if (recurrence === 'daily') d.setDate(d.getDate() + 1);
  else if (recurrence === 'weekly') d.setDate(d.getDate() + 7);
  else if (recurrence === 'monthly') d.setMonth(d.getMonth() + 1);
  return toDateStr(d);
}

/** Build a calendar grid (6 weeks) for a given year/month. Returns Date[] of length 42. */
export function calendarGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const startDay = first.getDay(); // 0=Sun
  const start = new Date(year, month, 1 - startDay);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }
  return days;
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
