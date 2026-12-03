import type { UserRole } from '@/store/api/types';
import type { AppNotification } from '@/store/api/endpoints/notificationsApi';

const rolePrefix = (role?: UserRole | string | null) => {
  if (!role) return '';
  return `/${String(role).toLowerCase()}`;
};

export const resolveNotificationPath = (
  notification: AppNotification,
  role?: UserRole | string | null,
): string | null => {
  const prefix = rolePrefix(role);
  const entityType = notification.entityType?.toUpperCase() ?? '';
  const entityId = notification.entityId;
  const type = String(notification.type).toUpperCase();

  if (entityType === 'PAYMENT' || type === 'PAYMENT_STATUS_CHANGED') {
    if (role === 'STUDENT') return '/student/payments';
    if (role === 'ADMIN') return '/admin/payments';
    return prefix ? `${prefix}/notifications` : null;
  }

  if (entityType === 'TEST_ATTEMPT' || entityType === 'TEST' || type === 'TEST_COMPLETED') {
    if (role === 'STUDENT') return '/student/tests';
    if (role === 'TEACHER') return '/teacher/tests';
    if (role === 'ADMIN') return '/admin/tests';
    return null;
  }

  if (
    entityType === 'PRACTICE_LESSON' ||
    type.startsWith('PRACTICE_') ||
    type === 'LESSON_REMINDER'
  ) {
    if (role === 'STUDENT') return '/student/practice';
    if (role === 'INSTRUCTOR') return '/instructor/practice';
    if (role === 'ADMIN') return '/admin/practice';
    if (role === 'TEACHER') return '/teacher/schedule';
    return null;
  }

  if (entityType === 'LESSON' || type.startsWith('LESSON_')) {
    if (role === 'STUDENT') return '/student/schedule';
    if (role === 'TEACHER') return '/teacher/schedule';
    if (role === 'INSTRUCTOR') return '/instructor/schedule';
    if (role === 'ADMIN') return '/admin/schedule';
    return null;
  }

  if (entityId && prefix) {
    return `${prefix}/notifications`;
  }

  return null;
};
