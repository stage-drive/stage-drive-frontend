import { App } from 'antd';
import { useNavigate } from 'react-router-dom';
import { pathForNotificationEntity } from '@/modules/notifications/utils/notificationLinks';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useLazyGetNotificationTargetQuery,
  useMarkNotificationReadMutation,
  type AppNotification,
} from '@/store/api/endpoints/notificationsApi';
import type { UserRole } from '@/store/api/types';

const statusOf = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error
    ? (error as { status?: number }).status
    : undefined;

export const useOpenNotification = (role?: UserRole | string | null) => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [markRead] = useMarkNotificationReadMutation();
  const [loadTarget] = useLazyGetNotificationTargetQuery();

  return async (notification: AppNotification) => {
    if (notification.readStatus === 'UNREAD') {
      try {
        await markRead(notification.id).unwrap();
      } catch (error: unknown) {
        message.error(getApiErrorMessage(error, 'Не вдалося позначити як прочитане'));
      }
    }

    if (!notification.entity) return;

    try {
      const target = await loadTarget(notification.id).unwrap();
      const path = pathForNotificationEntity(role, target);
      if (!path) {
        message.info('Для вашої ролі цю сутність не відкрити');
        return;
      }
      navigate(path);
    } catch (error: unknown) {
      const status = statusOf(error);
      if (status === 403) {
        message.warning('Немає доступу до пов’язаної сутності');
        return;
      }
      if (status === 404) {
        message.info('Пов’язану сутність не знайдено');
        return;
      }
      message.error(getApiErrorMessage(error, 'Не вдалося відкрити сповіщення'));
    }
  };
};
