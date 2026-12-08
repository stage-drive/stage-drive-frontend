import type { NotificationEntity } from '@/store/api/endpoints/notificationsApi';
import type { UserRole } from '@/store/api/types';

/**
 * Сторінка сутності після GET /notifications/{id}/target.
 * Маршрут збігається з тим, що ця роль уже може відкрити в інтерфейсі:
 * теорія — адмін у розкладі, викладач у журналі, студент у своєму розкладі;
 * практика — адмін, інструктор і студент на своїх сторінках практики;
 * тест — редактор для адміна і викладача, список студента з переходом до уроку;
 * спроба — лише студент;
 * оплата — власник, адмін і студент.
 */
export const pathForNotificationEntity = (
  role: UserRole | string | null | undefined,
  entity: NotificationEntity,
): string | null => {
  const id = encodeURIComponent(entity.id);

  switch (entity.type) {
    case 'THEORY_LESSON':
      if (role === 'ADMIN') return `/admin/schedule?lesson=${id}`;
      if (role === 'TEACHER') return `/teacher/attendance/${id}`;
      if (role === 'STUDENT') return `/student/schedule?lesson=${id}`;
      return null;
    case 'PRACTICE_LESSON':
      if (role === 'ADMIN') return `/admin/practice?lesson=${id}`;
      if (role === 'INSTRUCTOR') return `/instructor/practice?lesson=${id}`;
      if (role === 'STUDENT') return `/student/practice?lesson=${id}`;
      return null;
    case 'TEST':
      if (role === 'ADMIN') return `/admin/tests/${id}`;
      if (role === 'TEACHER') return `/teacher/tests/${id}`;
      if (role === 'STUDENT') return `/student/tests?test=${id}`;
      return null;
    case 'TEST_ATTEMPT':
      if (role === 'STUDENT') return `/student/tests/attempts/${id}`;
      return null;
    case 'PAYMENT':
      if (role === 'OWNER') return `/owner/payments?payment=${id}`;
      if (role === 'ADMIN') return `/admin/payments?payment=${id}`;
      if (role === 'STUDENT') return `/student/payments?payment=${id}`;
      return null;
    default:
      return null;
  }
};
