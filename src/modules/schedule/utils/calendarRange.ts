import { toSchoolDateTimeIso, wallClockInTimeZone } from '@/modules/schedule/utils/lessonTime';

export type ScheduleViewMode = 'day' | 'week' | 'month';

const DAY_MS = 24 * 60 * 60 * 1000;

export const addDays = (dateKey: string, days: number) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

export const todayKey = (timeZone: string) =>
  wallClockInTimeZone(new Date().toISOString(), timeZone).date;

const weekdayIndex = (dateKey: string) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};

export const startOfWeek = (dateKey: string) => {
  const weekday = weekdayIndex(dateKey);
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  return addDays(dateKey, mondayOffset);
};

export const startOfMonth = (dateKey: string) => `${dateKey.slice(0, 8)}01`;

export const addMonths = (dateKey: string, months: number) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + months, day)).toISOString().slice(0, 10);
};

export const shiftCursor = (cursor: string, mode: ScheduleViewMode, direction: -1 | 1) => {
  if (mode === 'day') return addDays(cursor, direction);
  if (mode === 'week') return addDays(cursor, direction * 7);
  return addMonths(cursor, direction);
};

export const boundsForView = (cursor: string, mode: ScheduleViewMode, timeZone: string) => {
  const start =
    mode === 'month' ? startOfMonth(cursor) : mode === 'week' ? startOfWeek(cursor) : cursor;
  const end =
    mode === 'month' ? addMonths(start, 1) : mode === 'week' ? addDays(start, 7) : addDays(start, 1);

  return {
    from: toSchoolDateTimeIso(start, '00:00', timeZone),
    to: toSchoolDateTimeIso(end, '00:00', timeZone),
  };
};

export const windowSpanMs = (from: string, to: string) =>
  new Date(to).getTime() - new Date(from).getTime();

export const monthGrid = (cursor: string) => {
  const first = startOfWeek(startOfMonth(cursor));
  return Array.from({ length: 42 }, (_, index) => addDays(first, index));
};

export const weekDays = (cursor: string) => {
  const first = startOfWeek(cursor);
  return Array.from({ length: 7 }, (_, index) => addDays(first, index));
};

export const formatDayLabel = (dateKey: string, compact = false) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('uk-UA', {
    weekday: 'short',
    day: 'numeric',
    ...(compact ? {} : { month: 'short' as const }),
    timeZone: 'UTC',
  });
};

export const formatViewTitle = (cursor: string, mode: ScheduleViewMode) => {
  const [year, month, day] = cursor.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (mode === 'day') {
    return date.toLocaleDateString('uk-UA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
  if (mode === 'week') {
    const start = startOfWeek(cursor);
    const end = addDays(start, 6);
    return `${formatDayLabel(start)} — ${formatDayLabel(end)}`;
  }
  return date.toLocaleDateString('uk-UA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};

export const isSameMonth = (dateKey: string, cursor: string) =>
  dateKey.slice(0, 7) === startOfMonth(cursor).slice(0, 7);

export const MAX_SCHEDULE_WINDOW_MS = 62 * DAY_MS;
