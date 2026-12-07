import type {
  LessonStatus,
  PracticeBookingStatus,
  PracticeCancelReason,
} from '@/store/api/endpoints/lessonsApi';

export const PRACTICE_NORM_HOURS = 40;
export const PRACTICE_NORM_MINUTES = PRACTICE_NORM_HOURS * 60;
export const PRACTICE_MIN_LEAD_MS = 2 * 60 * 60 * 1000;

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Очікує підтвердження',
  CONFIRMED: 'Підтверджено',
  REJECTED: 'Відхилено',
};

export const BOOKING_STATUS_COLORS: Record<string, string> = {
  PENDING: 'gold',
  CONFIRMED: 'green',
  REJECTED: 'red',
};

export const bookingStatusLabel = (status?: PracticeBookingStatus | null) =>
  status ? (BOOKING_STATUS_LABELS[status] ?? status) : null;

export const PRACTICE_MESSAGES = {
  noAccess: 'Немає доступу. Пройдіть курс теорії та отримайте допуск до практики.',
  awaitingPayment: 'Немає доступу до практики. Очікується оплата.',
  practiceCompleted: 'Практику завершено: 40 годин. Далі — іспит у ТСЦ МВД.',
  slotTaken: 'Обраний час уже недоступний. Будь ласка, оберіть інший час.',
  dayAlreadyBooked:
    'На цей день ви вже записані. Оберіть інший день або скасуйте наявне заняття.',
  cancelTooLate: 'Скасування заняття можливе не пізніше ніж за 2 години до початку.',
} as const;

export const remainingHoursMessage = (hoursLabel: string) =>
  `Залишилось ${hoursLabel} год. Оберіть слот, який не перевищує залишок.`;

export const instructorCancelledMessage = (when: string) =>
  `Заняття скасовано. Інструктор не може провести практику. ${when}.`;

export const LESSON_STATUS_LABELS: Record<LessonStatus, string> = {
  SCHEDULED: 'Заплановано',
  COMPLETED: 'Проведено',
  CANCELLED: 'Скасовано',
  NO_SHOW: 'Неявка',
};

export const LESSON_STATUS_COLORS: Record<LessonStatus, string> = {
  SCHEDULED: 'blue',
  COMPLETED: 'green',
  CANCELLED: 'default',
  NO_SHOW: 'orange',
};

export const CANNOT_CONDUCT_REASONS: Array<{ value: PracticeCancelReason; label: string }> = [
  { value: 'CAR_BREAKDOWN', label: 'Поломка автомобіля' },
  { value: 'VENUE_PROBLEM', label: 'Проблема на місці проведення' },
  { value: 'OTHER', label: 'Інше' },
];
