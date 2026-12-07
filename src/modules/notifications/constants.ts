import type { NotificationType } from '@/store/api/endpoints/notificationsApi';

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  SCHEDULE_CREATED: 'Нове заняття',
  SCHEDULE_RESCHEDULED: 'Перенесення заняття',
  SCHEDULE_CANCELLED: 'Скасування заняття',
  PRACTICE_BOOKED: 'Запит на практику',
  PRACTICE_ASSIGNED: 'Призначення практики',
  PRACTICE_CONFIRMED: 'Практика підтверджена',
  PRACTICE_REJECTED: 'Запит відхилено',
  PRACTICE_CANCELLED: 'Скасування практики',
  PRACTICE_RESCHEDULED: 'Перенесення практики',
  PRACTICE_COMPLETED: 'Практика проведена',
  PRACTICE_NO_SHOW: 'Неявка на практику',
  TEST_PUBLISHED: 'Новий тест',
  TEST_PASSED: 'Тест складено',
  TEST_FAILED: 'Тест не складено',
  PAYMENT_RECORDED: 'Нова оплата',
  PAYMENT_STATUS_CHANGED: 'Статус оплати',
};

export const notificationTypeLabel = (type: string) =>
  NOTIFICATION_TYPE_LABELS[type as NotificationType] ?? type;

/** Ant Design Tag color for notification type. */
export const notificationTypeTagColor = (type: string): string | undefined => {
  switch (type as NotificationType) {
    case 'TEST_PASSED':
    case 'PRACTICE_CONFIRMED':
    case 'PRACTICE_COMPLETED':
    case 'PAYMENT_RECORDED':
      return 'success';
    case 'TEST_FAILED':
    case 'PRACTICE_REJECTED':
    case 'PRACTICE_CANCELLED':
    case 'SCHEDULE_CANCELLED':
    case 'PRACTICE_NO_SHOW':
      return 'error';
    case 'SCHEDULE_RESCHEDULED':
    case 'PRACTICE_RESCHEDULED':
    case 'PAYMENT_STATUS_CHANGED':
      return 'warning';
    case 'SCHEDULE_CREATED':
    case 'PRACTICE_BOOKED':
    case 'PRACTICE_ASSIGNED':
    case 'TEST_PUBLISHED':
      return 'processing';
    default:
      return undefined;
  }
};
