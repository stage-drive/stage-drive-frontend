import { useState } from 'react';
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
import { CheckOutlined, EllipsisOutlined, EyeOutlined, UndoOutlined } from '@ant-design/icons';
import { notificationTypeLabel } from '@/modules/notifications/constants';
import { useOpenNotification } from '@/modules/notifications/utils/useOpenNotification';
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
  useMarkNotificationUnreadMutation,
  type AppNotification,
  type NotificationReadStatus,
} from '@/store/api/endpoints/notificationsApi';

const { Title, Text } = Typography;

type FilterValue = 'ALL' | NotificationReadStatus;

export const NotificationsPage = () => {
  const { message } = App.useApp();
  const { data: me } = useGetMeQuery();
  const { rowSelection } = useTableSelection();
  const [filter, setFilter] = useState<FilterValue>('ALL');
  const [page, setPage] = useState(1);
  const openNotification = useOpenNotification(me?.role);

  const { data, isLoading, isFetching, error, refetch } = useGetNotificationsQuery({
    readStatus: filter === 'ALL' ? undefined : filter,
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
  });
  const [markRead] = useMarkNotificationReadMutation();
  const [markUnread] = useMarkNotificationUnreadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation();

  const setStatus = async (notification: AppNotification, status: NotificationReadStatus) => {
    const request = status === 'READ' ? markRead : markUnread;
    try {
      await request(notification.id).unwrap();
      message.success(status === 'READ' ? 'Позначено як прочитане' : 'Позначено як непрочитане');
    } catch (err: unknown) {
      message.error(
        getApiErrorMessage(
          err,
          status === 'READ'
            ? 'Не вдалося позначити як прочитане'
            : 'Не вдалося позначити як непрочитане',
        ),
      );
    }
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
          <Text type="secondary">
            {data ? `Непрочитаних: ${data.unreadCount}` : 'Ваші сповіщення в цій автошколі'}
          </Text>
        </Flex>
        <Button
          loading={isMarkingAll}
          disabled={(data?.unreadCount ?? 0) === 0}
          onClick={() => void onMarkAll()}
        >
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
        dataSource={data?.items ?? []}
        pagination={{
          current: page,
          pageSize: DEFAULT_TABLE_PAGE_SIZE,
          total: data?.pagination?.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        onRow={(row) => ({
          onClick: () => void openNotification(row),
          style: { cursor: row.entity ? 'pointer' : 'default' },
        })}
        columns={[
          {
            title: 'Статус',
            key: 'read',
            width: 140,
            render: (_, row) =>
              row.readStatus === 'READ' ? (
                <Tag>Прочитано</Tag>
              ) : (
                <Tag color="blue">Непрочитане</Tag>
              ),
          },
          {
            title: 'Тип',
            dataIndex: 'type',
            width: 200,
            render: (value: string) => notificationTypeLabel(value),
          },
          {
            title: 'Текст',
            dataIndex: 'text',
            render: (value: string, row) => <Text strong={row.readStatus === 'UNREAD'}>{value}</Text>,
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
              const unread = row.readStatus === 'UNREAD';
              const items = [
                unread
                  ? { key: 'read', icon: <CheckOutlined />, label: 'Прочитати' }
                  : { key: 'unread', icon: <UndoOutlined />, label: 'Непрочитане' },
                ...(row.entity
                  ? [{ key: 'open', icon: <EyeOutlined />, label: 'Відкрити' }]
                  : []),
              ];

              return (
                <Flex justify="end" onClick={(event) => event.stopPropagation()}>
                  <Dropdown
                    trigger={['click']}
                    menu={{
                      items,
                      onClick: ({ key }) => {
                        if (key === 'read') void setStatus(row, 'READ');
                        if (key === 'unread') void setStatus(row, 'UNREAD');
                        if (key === 'open') void openNotification(row);
                      },
                    }}
                  >
                    <Button
                      type="text"
                      icon={<EllipsisOutlined />}
                      aria-label={`Дії для сповіщення ${notificationTypeLabel(row.type)}`}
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
