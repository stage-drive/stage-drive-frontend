import { useNavigate } from 'react-router-dom';
import { App, Badge, Button, Dropdown, Empty, Flex, List, Spin, Tag, Typography } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { notificationTypeLabel } from '@/modules/notifications/constants';
import { resolveNotificationPath } from '@/modules/notifications/utils/notificationLinks';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useGetNotificationsQuery,
  useGetUnreadNotificationsCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type AppNotification,
} from '@/store/api/endpoints/notificationsApi';
import type { UserRole } from '@/store/api/types';

const { Text } = Typography;

interface NotificationsDropdownProps {
  role?: UserRole | string | null;
  centerPath: string;
}

export const NotificationsDropdown = ({ role, centerPath }: NotificationsDropdownProps) => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { data: unreadCount = 0 } = useGetUnreadNotificationsCountQuery(undefined, {
    pollingInterval: 60_000,
  });
  const { data, isLoading, isError } = useGetNotificationsQuery({ limit: 8 });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation();

  const items = data?.notifications ?? [];

  const openNotification = async (notification: AppNotification) => {
    if (!notification.isRead) {
      try {
        await markRead(notification.id).unwrap();
      } catch (err: unknown) {
        message.error(getApiErrorMessage(err, 'Не вдалося позначити як прочитане'));
      }
    }
    const path = resolveNotificationPath(notification, role) ?? centerPath;
    navigate(path);
  };

  const onMarkAll = async () => {
    try {
      await markAllRead().unwrap();
      message.success('Усі сповіщення прочитано');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося позначити всі як прочитані'));
    }
  };

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      popupRender={() => (
        <div
          style={{
            width: 360,
            maxHeight: 480,
            overflow: 'auto',
            background: 'var(--ant-color-bg-elevated, #fff)',
            borderRadius: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            padding: 8,
          }}
        >
          <Flex align="center" justify="space-between" style={{ padding: '4px 8px 8px' }}>
            <Text strong>Сповіщення</Text>
            <Button
              type="link"
              size="small"
              disabled={unreadCount === 0}
              loading={isMarkingAll}
              onClick={() => void onMarkAll()}
            >
              Прочитати всі
            </Button>
          </Flex>

          {isLoading ? (
            <Flex justify="center" style={{ padding: 24 }}>
              <Spin />
            </Flex>
          ) : isError ? (
            <Empty description="Не вдалося завантажити" style={{ padding: 16 }} />
          ) : items.length === 0 ? (
            <Empty description="Немає сповіщень" style={{ padding: 16 }} />
          ) : (
            <List
              dataSource={items}
              renderItem={(item) => (
                <List.Item
                  style={{
                    cursor: 'pointer',
                    padding: '10px 8px',
                    background: item.isRead ? undefined : 'rgba(22, 119, 255, 0.06)',
                    borderRadius: 8,
                  }}
                  onClick={() => void openNotification(item)}
                >
                  <Flex vertical gap={4} style={{ width: '100%' }}>
                    <Flex justify="space-between" gap={8}>
                      <Text strong={!item.isRead} ellipsis>
                        {item.title}
                      </Text>
                      {!item.isRead ? <Badge status="processing" /> : null}
                    </Flex>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {item.body}
                    </Text>
                    <Flex justify="space-between" gap={8}>
                      <Tag style={{ marginInlineEnd: 0 }}>{notificationTypeLabel(item.type)}</Tag>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {new Date(item.createdAt).toLocaleString('uk-UA')}
                      </Text>
                    </Flex>
                  </Flex>
                </List.Item>
              )}
            />
          )}

          <Button
            type="link"
            block
            onClick={() => navigate(centerPath)}
            style={{ marginTop: 4 }}
          >
            Усі сповіщення
          </Button>
        </div>
      )}
    >
      <Button
        type="text"
        shape="circle"
        aria-label={
          unreadCount > 0
            ? `Сповіщення: ${unreadCount} непрочитаних`
            : 'Сповіщення'
        }
        icon={
          <Badge count={unreadCount} size="small" overflowCount={99}>
            <BellOutlined style={{ fontSize: 18 }} />
          </Badge>
        }
      />
    </Dropdown>
  );
};
