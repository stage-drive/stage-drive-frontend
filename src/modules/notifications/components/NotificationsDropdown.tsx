import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Badge, Button, Dropdown, Empty, Flex, List, Spin, Tag, Typography } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import {
  notificationTypeLabel,
  notificationTypeTagColor,
} from '@/modules/notifications/constants';
import { useOpenNotification } from '@/modules/notifications/utils/useOpenNotification';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useGetNotificationsQuery,
  useGetUnreadNotificationsCountQuery,
  useMarkAllNotificationsReadMutation,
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
  const [open, setOpen] = useState(false);
  const { data: unread } = useGetUnreadNotificationsCountQuery(undefined, {
    pollingInterval: 60_000,
  });
  const unreadCount = unread?.count ?? 0;
  const { data, isLoading, isError, refetch } = useGetNotificationsQuery(
    { limit: 10 },
    { skip: !open },
  );
  const [markAllRead, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation();
  const openNotification = useOpenNotification(role);
  const items = data?.items ?? [];

  const onMarkAll = async () => {
    try {
      await markAllRead().unwrap();
      message.success('Усі сповіщення прочитано');
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, 'Не вдалося позначити всі як прочитані'));
    }
  };

  return (
    <Dropdown
      open={open}
      onOpenChange={setOpen}
      trigger={['click']}
      placement="bottomRight"
      popupRender={() => (
        <div
          style={{
            width: 'min(380px, calc(100vw - 24px))',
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
            <Empty
              description="Не вдалося завантажити"
              style={{ padding: 16 }}
            >
              <Button size="small" onClick={() => void refetch()}>
                Повторити
              </Button>
            </Empty>
          ) : items.length === 0 ? (
            <Empty description="Немає сповіщень" style={{ padding: 16 }} />
          ) : (
            <List
              dataSource={items}
              renderItem={(item) => {
                const unreadItem = item.readStatus === 'UNREAD';
                return (
                  <List.Item
                    style={{
                      cursor: 'pointer',
                      padding: '10px 8px',
                      background: unreadItem ? 'rgba(22, 119, 255, 0.06)' : undefined,
                      borderRadius: 8,
                    }}
                    onClick={() => {
                      setOpen(false);
                      void openNotification(item);
                    }}
                  >
                    <Flex vertical gap={4} style={{ width: '100%', minWidth: 0 }}>
                      <Flex justify="space-between" gap={8} align="start">
                        <Text
                          strong={unreadItem}
                          style={{
                            flex: 1,
                            minWidth: 0,
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                          }}
                        >
                          {item.text}
                        </Text>
                        {unreadItem ? <Badge status="processing" /> : null}
                      </Flex>
                      <Flex justify="space-between" gap={8} wrap>
                        <Tag
                          color={notificationTypeTagColor(item.type)}
                          style={{ marginInlineEnd: 0 }}
                        >
                          {notificationTypeLabel(item.type)}
                        </Tag>
                        <Text type="secondary" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                          {new Date(item.createdAt).toLocaleString('uk-UA', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </Flex>
                    </Flex>
                  </List.Item>
                );
              }}
            />
          )}

          <Button
            type="link"
            block
            onClick={() => {
              setOpen(false);
              navigate(centerPath);
            }}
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
          unreadCount > 0 ? `Сповіщення: ${unreadCount} непрочитаних` : 'Сповіщення'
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
