import type { DayOfWeek, TimeOffItem, WorkingHoursInterval } from '@/store/api/endpoints/instructorsApi';
import type { PracticeLesson } from '@/store/api/endpoints/lessonsApi';
import { toSchoolDateTimeIso, wallClockInTimeZone } from '@/modules/schedule/utils/lessonTime';
import { addDays, startOfWeek, weekDays } from '@/modules/schedule/utils/calendarRange';

/** Як у swagger: слот 120 хв, крок від початку інтервалу working-hours. */
export const PRACTICE_SLOT_DURATION_MIN = 120;

export type PreviewSlotStatus = 'FREE' | 'BOOKED' | 'TIME_OFF' | 'PAST';

export interface PracticeSlotPreview {
  id: string;
  dateKey: string;
  startMin: number;
  endMin: number;
  scheduledAt: string;
  endsAt: string;
  status: PreviewSlotStatus;
  lesson?: PracticeLesson;
}

const DOW_BY_UTC_WEEKDAY: DayOfWeek[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const parseHmToMinutes = (value: string) => {
  if (value === '24:00') return 24 * 60;
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
};

const formatMinutes = (total: number) => {
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

const dayOfWeekForDateKey = (dateKey: string): DayOfWeek => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return DOW_BY_UTC_WEEKDAY[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
};

const rangesOverlap = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  aStart < bEnd && aEnd > bStart;

const lessonWindowMs = (lesson: PracticeLesson) => {
  const start = new Date(lesson.scheduledAt).getTime();
  const end = lesson.endsAt
    ? new Date(lesson.endsAt).getTime()
    : start + (lesson.durationMin || PRACTICE_SLOT_DURATION_MIN) * 60_000;
  return { start, end };
};

export const buildPracticeSlotsPreview = ({
  weekCursor,
  timeZone,
  intervals,
  lessons,
  timeOff,
  now = Date.now(),
}: {
  weekCursor: string;
  timeZone: string;
  intervals: WorkingHoursInterval[];
  lessons: PracticeLesson[];
  timeOff: TimeOffItem[];
  now?: number;
}): PracticeSlotPreview[] => {
  const days = weekDays(weekCursor);
  const byDow = new Map<DayOfWeek, WorkingHoursInterval[]>();
  for (const interval of intervals) {
    const list = byDow.get(interval.dayOfWeek) ?? [];
    list.push(interval);
    byDow.set(interval.dayOfWeek, list);
  }

  const activeLessons = lessons.filter((lesson) => lesson.status === 'SCHEDULED');
  const slots: PracticeSlotPreview[] = [];

  for (const dateKey of days) {
    const dow = dayOfWeekForDateKey(dateKey);
    for (const interval of byDow.get(dow) ?? []) {
      const startBound = parseHmToMinutes(interval.start);
      const endBound = parseHmToMinutes(interval.end);
      for (
        let startMin = startBound;
        startMin + PRACTICE_SLOT_DURATION_MIN <= endBound;
        startMin += PRACTICE_SLOT_DURATION_MIN
      ) {
        const endMin = startMin + PRACTICE_SLOT_DURATION_MIN;
        const scheduledAt = toSchoolDateTimeIso(dateKey, formatMinutes(startMin), timeZone);
        const endsAt = toSchoolDateTimeIso(dateKey, formatMinutes(endMin), timeZone);
        const slotStart = new Date(scheduledAt).getTime();
        const slotEnd = new Date(endsAt).getTime();

        const off = timeOff.some((item) => {
          const offStart = new Date(item.startsAt).getTime();
          const offEnd = new Date(item.endsAt).getTime();
          return rangesOverlap(slotStart, slotEnd, offStart, offEnd);
        });

        const lesson = activeLessons.find((item) => {
          const window = lessonWindowMs(item);
          return rangesOverlap(slotStart, slotEnd, window.start, window.end);
        });

        let status: PreviewSlotStatus = 'FREE';
        if (slotEnd <= now) status = 'PAST';
        else if (off) status = 'TIME_OFF';
        else if (lesson) status = 'BOOKED';

        slots.push({
          id: `${dateKey}-${startMin}`,
          dateKey,
          startMin,
          endMin,
          scheduledAt,
          endsAt,
          status,
          lesson,
        });
      }
    }
  }

  return slots;
};

export const weekTitle = (weekCursor: string, timeZone: string) => {
  const start = startOfWeek(weekCursor);
  const end = addDays(start, 6);
  const startLabel = new Date(toSchoolDateTimeIso(start, '12:00', timeZone)).toLocaleDateString(
    'uk-UA',
    { day: 'numeric', month: 'short', timeZone },
  );
  const endLabel = new Date(toSchoolDateTimeIso(end, '12:00', timeZone)).toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  });
  return `${startLabel} — ${endLabel}`;
};

export { wallClockInTimeZone, startOfWeek, addDays, weekDays };
