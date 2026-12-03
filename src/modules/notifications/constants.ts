import type { NotificationType } from '@/store/api/endpoints/notificationsApi';

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  PRACTICE_BOOKED: 'Бронювання практики',
  PRACTICE_CANCELLED: 'Скасування практики',
  PRACTICE_RESCHEDULED: 'Перенесення практики',
  LESSON_CREATED: 'Нове заняття',
  LESSON_CANCELLED: 'Скасування заняття',
  LESSON_RESCHEDULED: 'Перенесення заняття',
  LESSON_REMINDER: 'Нагадування',
  TEST_COMPLETED: 'Результат тесту',
  PAYMENT_STATUS_CHANGED: 'Статус оплати',
  SYSTEM: 'Системне',
};

export const notificationTypeLabel = (type: string) =>
  NOTIFICATION_TYPE_LABELS[type as NotificationType] ?? type;
