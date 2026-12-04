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
