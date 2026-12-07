import {
  CANNOT_CONDUCT_REASONS,
  instructorCancelledMessage,
  PRACTICE_MESSAGES,
  PRACTICE_MIN_LEAD_MS,
  PRACTICE_NORM_MINUTES,
  remainingHoursMessage,
} from '@/modules/practice/constants';
import { wallClockInTimeZone } from '@/modules/schedule/utils/lessonTime';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import type { PracticeLesson, ScheduleQuery } from '@/store/api/endpoints/lessonsApi';
import type { StudentProfile, TrainingStatus } from '@/store/api/endpoints/studentsApi';

type AdmittedStatus = Extract<TrainingStatus, 'THEORY_COMPLETED' | 'PRACTICE' | 'EXAM' | 'GRADUATED'>;

const ADMITTED_STATUSES = new Set<AdmittedStatus>([
  'THEORY_COMPLETED',
  'PRACTICE',
  'EXAM',
  'GRADUATED',
]);

const BOOKABLE_STATUSES = new Set<TrainingStatus>(['THEORY_COMPLETED', 'PRACTICE']);

export const hasPracticeAdmission = (profile?: StudentProfile | null) =>
  Boolean(profile?.instructorId && profile.carId && ADMITTED_STATUSES.has(profile.trainingStatus as AdmittedStatus));

export const canBookPractice = (profile: StudentProfile | null | undefined, accountStatus?: string) =>
  Boolean(
    profile &&
      accountStatus === 'ACTIVE' &&
      BOOKABLE_STATUSES.has(profile.trainingStatus) &&
      profile.instructorId &&
      profile.carId,
  );

export const isAtLeastTwoHoursAway = (scheduledAt: string, now = Date.now()) =>
  new Date(scheduledAt).getTime() - now >= PRACTICE_MIN_LEAD_MS;

export const remainingPracticeMinutes = (completedMinutes: number) =>
  Math.max(0, PRACTICE_NORM_MINUTES - completedMinutes);

export const isPracticeNormReached = (completedMinutes: number) =>
  completedMinutes >= PRACTICE_NORM_MINUTES;

export const slotFitsPracticeNorm = (completedMinutes: number, durationMin: number) =>
  completedMinutes + durationMin <= PRACTICE_NORM_MINUTES;

export const practiceProgressPercent = (completedMinutes: number) =>
  Math.min(100, Math.round((completedMinutes / PRACTICE_NORM_MINUTES) * 100));

export const formatPracticeHours = (minutes: number) => {
  const hours = Math.round((minutes / 60) * 10) / 10;
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace('.', ',');
};

export const formatDuration = (minutes: number) => {
  if (minutes > 0 && minutes % 60 === 0) {
    const hours = minutes / 60;
    if (hours === 1) return '1 година';
    return `${hours} год`;
  }
  return `${minutes} хв`;
};

export const practiceDateKey = (iso: string, timeZone: string) =>
  wallClockInTimeZone(iso, timeZone).date;

export const formatPracticeDate = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleDateString('uk-UA', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    timeZone,
  });

export const formatPracticeClock = (iso: string, timeZone: string) =>
  wallClockInTimeZone(iso, timeZone).time;

export const personName = (person?: { firstName: string; lastName: string } | null) =>
  person ? `${person.lastName} ${person.firstName}` : 'Вільний слот';

export const compareByStart = (left: { scheduledAt: string }, right: { scheduledAt: string }) =>
  new Date(left.scheduledAt).getTime() - new Date(right.scheduledAt).getTime();

export const isOpenPracticeSlot = (lesson: PracticeLesson) =>
  lesson.status === 'SCHEDULED' && !lesson.student;

export const lessonComment = (lesson: PracticeLesson) =>
  lesson.instructorComment?.trim() || lesson.comment?.trim() || '';

export const isInstructorCancelledLesson = (lesson: PracticeLesson) => {
  if (lesson.status !== 'CANCELLED') return false;
  if (lesson.cancellation?.by === 'INSTRUCTOR') return true;
  const raw = [lesson.cancelReason, lesson.cancellation?.reason, lessonComment(lesson)]
    .filter(Boolean)
    .join(' ');
  return CANNOT_CONDUCT_REASONS.some(
    (reason) => reason.value !== 'OTHER' && (raw.includes(reason.value) || raw.includes(reason.label)),
  );
};

export const formatPracticeMoment = (iso: string, timeZone: string) => {
  const { date, time } = wallClockInTimeZone(iso, timeZone);
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year} о ${time}`;
};

export const instructorCancelledText = (lesson: PracticeLesson, timeZone: string) =>
  isInstructorCancelledLesson(lesson)
    ? instructorCancelledMessage(formatPracticeMoment(lesson.scheduledAt, timeZone))
    : null;

export const slotTooLongMessage = (completedMinutes: number) =>
  remainingHoursMessage(formatPracticeHours(remainingPracticeMinutes(completedMinutes)));

export const readBookError = (error: unknown) => {
  const message = getApiErrorMessage(error, PRACTICE_MESSAGES.slotTaken);
  if (/на цей день|уже є заплановане|уже є запис/i.test(message)) {
    return /на цей день/i.test(message)
      ? PRACTICE_MESSAGES.dayAlreadyBooked
      : message;
  }
  const status = (error as { status?: number }).status;
  if (status === 409) return message || PRACTICE_MESSAGES.slotTaken;
  return message;
};

export const readStudentCancelError = (error: unknown) => {
  const message = getApiErrorMessage(error, PRACTICE_MESSAGES.cancelTooLate);
  if (/2 годин/i.test(message)) return PRACTICE_MESSAGES.cancelTooLate;
  return message;
};

const SCHEDULE_WINDOW_MS = 61 * 24 * 60 * 60 * 1000;

export const upcomingPracticeQuery = (now = Date.now()): ScheduleQuery => ({
  from: new Date(now).toISOString(),
  to: new Date(now + SCHEDULE_WINDOW_MS).toISOString(),
  includeCancelled: true,
});

export const recentPracticeQuery = (now = Date.now()): ScheduleQuery => ({
  from: new Date(now - SCHEDULE_WINDOW_MS).toISOString(),
  to: new Date(now).toISOString(),
  includeCancelled: true,
});

export const upcomingSlotsQuery = (now = Date.now()): ScheduleQuery => ({
  from: new Date(now).toISOString(),
  to: new Date(now + SCHEDULE_WINDOW_MS).toISOString(),
});

export const mergePracticeLessons = (...groups: PracticeLesson[][]) => {
  const lessons = new Map<string, PracticeLesson>();
  for (const group of groups) {
    for (const lesson of group) lessons.set(lesson.id, lesson);
  }
  return [...lessons.values()];
};
