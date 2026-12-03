import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Dropdown,
  Flex,
  Segmented,
  Table,
  Tag,
  Typography,
} from 'antd';
import { CheckOutlined, EllipsisOutlined, EyeOutlined } from '@ant-design/icons';
import { notificationTypeLabel } from '@/modules/notifications/constants';
import { resolveNotificationPath } from '@/modules/notifications/utils/notificationLinks';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetMeQuery } from '@/store/api/endpoints/authApi';
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type AppNotification,
  type NotificationReadStatus,
} from '@/store/api/endpoints/notificationsApi';

const { Title, Text } = Typography;

type FilterValue = 'ALL' | NotificationReadStatus;

export const NotificationsPage = () => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { data: me } = useGetMeQuery();
  const { rowSelection } = useTableSelection();
  const [filter, setFilter] = useState<FilterValue>('ALL');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, error, refetch } = useGetNotificationsQuery({
    status: filter === 'ALL' ? undefined : filter,
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
  });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation();

  const openNotification = async (notification: AppNotification) => {
    if (!notification.isRead) {
      try {
        await markRead(notification.id).unwrap();
      } catch (err: unknown) {
        message.error(getApiErrorMessage(err, 'Не вдалося позначити як прочитане'));
      }
    }
    const path = resolveNotificationPath(notification, me?.role);
    if (path) navigate(path);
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
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Сповіщення
          </Title>
          <Text type="secondary">In-App повідомлення про розклад, практику, тести та оплати</Text>
        </Flex>
        <Button loading={isMarkingAll} onClick={() => void onMarkAll()}>
          Позначити всі як прочитані
        </Button>
      </Flex>

      {error ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити сповіщення"
          action={
            <Button size="small" onClick={() => void refetch()}>
              Повторити
            </Button>
          }
        />
      ) : null}

      <Segmented
        value={filter}
        onChange={(value) => {
          setFilter(value as FilterValue);
          setPage(1);
        }}
        options={[
          { label: 'Усі', value: 'ALL' },
          { label: 'Непрочитані', value: 'UNREAD' },
          { label: 'Прочитані', value: 'READ' },
        ]}
      />

      <Table
        rowKey="id"
        rowSelection={rowSelection}
        loading={isLoading || isFetching}
        dataSource={data?.notifications ?? []}
        pagination={{
          current: page,
          pageSize: DEFAULT_TABLE_PAGE_SIZE,
          total: data?.pagination?.total ?? data?.notifications.length ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        onRow={(row) => ({
          onClick: () => void openNotification(row),
          style: { cursor: 'pointer' },
        })}
        columns={[
          {
            title: 'Статус',
            key: 'read',
            width: 120,
            render: (_, row) =>
              row.isRead ? <Tag>Прочитано</Tag> : <Tag color="blue">Непрочитане</Tag>,
          },
          {
            title: 'Тип',
            dataIndex: 'type',
            width: 180,
            render: (value: string) => notificationTypeLabel(value),
          },
          {
            title: 'Заголовок',
            dataIndex: 'title',
            render: (value: string, row) => (
              <Flex vertical gap={2}>
                <Text strong={!row.isRead}>{value}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {row.body}
                </Text>
              </Flex>
            ),
          },
          {
            title: 'Дата',
            dataIndex: 'createdAt',
            width: 180,
            render: (value: string) => new Date(value).toLocaleString('uk-UA'),
          },
          {
            title: 'Дії',
            key: 'actions',
            width: 80,
            render: (_, row) => {
              const canOpen = Boolean(resolveNotificationPath(row, me?.role));
              const items = [
                ...(!row.isRead
                  ? [{ key: 'read', icon: <CheckOutlined />, label: 'Прочитати' }]
                  : []),
                ...(canOpen
                  ? [{ key: 'open', icon: <EyeOutlined />, label: 'Відкрити' }]
                  : []),
              ];
              if (items.length === 0) return null;

              return (
                <Flex justify="end" onClick={(event) => event.stopPropagation()}>
                  <Dropdown
                    trigger={['click']}
                    menu={{
                      items,
                      onClick: ({ key }) => {
                        if (key === 'read') {
                          void markRead(row.id)
                            .unwrap()
                            .then(() => message.success('Позначено як прочитане'))
                            .catch((err: unknown) =>
                              message.error(
                                getApiErrorMessage(err, 'Не вдалося позначити як прочитане'),
                              ),
                            );
                        }
                        if (key === 'open') void openNotification(row);
                      },
                    }}
                  >
                    <Button
                      type="text"
                      icon={<EllipsisOutlined />}
                      aria-label={`Дії для ${row.title}`}
                    />
                  </Dropdown>
                </Flex>
              );
            },
          },
        ]}
      />
    </Flex>
  );
};
