import { useState } from 'react';
import {
  Alert,
  App,
  Button,
  Dropdown,
  Flex,
  Popconfirm,
  Segmented,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  CheckOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  EyeOutlined,
  UndoOutlined,
} from '@ant-design/icons';
import { notificationTypeLabel } from '@/modules/notifications/constants';
import { useOpenNotification } from '@/modules/notifications/utils/useOpenNotification';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetMeQuery } from '@/store/api/endpoints/authApi';
import {
  useClearAllNotificationsMutation,
  useDeleteNotificationMutation,
  useDeleteNotificationsMutation,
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
  const { selectedRowKeys, rowSelection, clearSelection } = useTableSelection();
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
  const [deleteSelected, { isLoading: isDeletingSelected }] =
    useDeleteNotificationsMutation();
  const [clearAll, { isLoading: isClearing }] = useClearAllNotificationsMutation();
  const [deleteOne, { isLoading: isDeletingOne }] = useDeleteNotificationMutation();

  const selectedCount = selectedRowKeys.length;
  const totalCount = data?.pagination?.total ?? 0;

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

  const onDeleteSelected = async () => {
    try {
      const result = await deleteSelected(selectedRowKeys.map(String)).unwrap();
      clearSelection();
      message.success(
        result.deleted > 0
          ? `Видалено сповіщень: ${result.deleted}`
          : 'Нічого не видалено',
      );
      if ((data?.items.length ?? 0) <= selectedCount && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося видалити вибрані сповіщення'));
    }
  };

  const onClearAll = async () => {
    try {
      const result = await clearAll().unwrap();
      clearSelection();
      setPage(1);
      message.success(
        result.deleted > 0
          ? `Очищено сповіщень: ${result.deleted}`
          : 'Список уже порожній',
      );
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося очистити сповіщення'));
    }
  };

  const onDeleteOne = async (notification: AppNotification) => {
    try {
      await deleteOne(notification.id).unwrap();
      clearSelection();
      message.success('Сповіщення видалено');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося видалити сповіщення'));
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
        <Flex gap={8} wrap>
          <Popconfirm
            title="Видалити вибрані сповіщення?"
            description={`Буде видалено: ${selectedCount}`}
            okText="Видалити"
            cancelText="Скасувати"
            okButtonProps={{ danger: true, loading: isDeletingSelected }}
            disabled={selectedCount === 0}
            onConfirm={() => void onDeleteSelected()}
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              disabled={selectedCount === 0}
              loading={isDeletingSelected}
            >
              Видалити вибрані{selectedCount > 0 ? ` (${selectedCount})` : ''}
            </Button>
          </Popconfirm>
          <Popconfirm
            title="Очистити всі сповіщення?"
            description="Усі ваші сповіщення буде видалено без відновлення."
            okText="Очистити"
            cancelText="Скасувати"
            okButtonProps={{ danger: true, loading: isClearing }}
            disabled={totalCount === 0}
            onConfirm={() => void onClearAll()}
          >
            <Button danger disabled={totalCount === 0} loading={isClearing}>
              Очистити всі
            </Button>
          </Popconfirm>
          <Button
            loading={isMarkingAll}
            disabled={(data?.unreadCount ?? 0) === 0}
            onClick={() => void onMarkAll()}
          >
            Позначити всі як прочитані
          </Button>
        </Flex>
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
          clearSelection();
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
        loading={isLoading || isFetching || isDeletingOne}
        dataSource={data?.items ?? []}
        pagination={{
          current: page,
          pageSize: DEFAULT_TABLE_PAGE_SIZE,
          total: totalCount,
          onChange: (nextPage) => {
            setPage(nextPage);
            clearSelection();
          },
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
            render: (value: string, row) => (
              <Text strong={row.readStatus === 'UNREAD'}>{value}</Text>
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
              const unread = row.readStatus === 'UNREAD';
              const items = [
                unread
                  ? { key: 'read', icon: <CheckOutlined />, label: 'Прочитати' }
                  : { key: 'unread', icon: <UndoOutlined />, label: 'Непрочитане' },
                ...(row.entity
                  ? [{ key: 'open', icon: <EyeOutlined />, label: 'Відкрити' }]
                  : []),
                {
                  key: 'delete',
                  icon: <DeleteOutlined />,
                  label: 'Видалити',
                  danger: true,
                },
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
                        if (key === 'delete') void onDeleteOne(row);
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
