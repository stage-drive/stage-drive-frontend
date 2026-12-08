import { useState } from 'react';
import {
  Alert,
  App,
  Button,
  Checkbox,
  Dropdown,
  Empty,
  Flex,
  Grid,
  List,
  Pagination,
  Popconfirm,
  Segmented,
  Spin,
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
import {
  notificationTypeLabel,
  notificationTypeTagColor,
} from '@/modules/notifications/constants';
import { useOpenNotification } from '@/modules/notifications/utils/useOpenNotification';
import { DEFAULT_TABLE_PAGE_SIZE } from '@/shared/hooks/useTableSelection';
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

const formatDate = (value: string) =>
  new Date(value).toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const NotificationsPage = () => {
  const { message, modal } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { data: me } = useGetMeQuery();
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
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

  const selectedCount = selectedKeys.length;
  const totalCount = data?.pagination?.total ?? 0;
  const items = data?.items ?? [];
  const selectedKeySet = new Set(selectedKeys);
  const pageAllSelected = items.length > 0 && items.every((item) => selectedKeySet.has(item.id));
  const pageSomeSelected = items.some((item) => selectedKeySet.has(item.id));

  const resetSelection = () => setSelectedKeys([]);

  const toggleKey = (id: string, checked: boolean) => {
    setSelectedKeys((prev) => {
      if (checked) return prev.includes(id) ? prev : [...prev, id];
      return prev.filter((key) => key !== id);
    });
  };

  const togglePage = (checked: boolean) => {
    if (!checked) {
      setSelectedKeys((prev) => prev.filter((key) => !items.some((item) => item.id === key)));
      return;
    }
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      items.forEach((item) => next.add(item.id));
      return Array.from(next);
    });
  };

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
      const result = await deleteSelected(selectedKeys).unwrap();
      resetSelection();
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
      resetSelection();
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

  const onDeleteOne = (notification: AppNotification) => {
    modal.confirm({
      title: 'Видалити сповіщення?',
      content: 'Цю дію не можна скасувати.',
      okText: 'Видалити',
      cancelText: 'Скасувати',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteOne(notification.id).unwrap();
          setSelectedKeys((prev) => prev.filter((key) => key !== notification.id));
          message.success('Сповіщення видалено');
        } catch (err: unknown) {
          message.error(getApiErrorMessage(err, 'Не вдалося видалити сповіщення'));
        }
      },
    });
  };

  return (
    <Flex vertical gap={isMobile ? 12 : 16}>
      <Flex
        align={isMobile ? 'stretch' : 'center'}
        justify="space-between"
        gap={12}
        vertical={isMobile}
      >
        <Flex vertical gap={4}>
          <Title level={isMobile ? 4 : 3} style={{ margin: 0 }}>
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
              size={isMobile ? 'small' : 'middle'}
            >
              {isMobile
                ? `Видалити${selectedCount > 0 ? ` (${selectedCount})` : ''}`
                : `Видалити вибрані${selectedCount > 0 ? ` (${selectedCount})` : ''}`}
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
            <Button
              danger
              disabled={totalCount === 0}
              loading={isClearing}
              size={isMobile ? 'small' : 'middle'}
            >
              Очистити всі
            </Button>
          </Popconfirm>
          <Button
            loading={isMarkingAll}
            disabled={(data?.unreadCount ?? 0) === 0}
            onClick={() => void onMarkAll()}
            size={isMobile ? 'small' : 'middle'}
          >
            {isMobile ? 'Прочитати всі' : 'Позначити всі як прочитані'}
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

      <Flex align="center" justify="space-between" gap={12} wrap>
        <Segmented
          value={filter}
          block={isMobile}
          onChange={(value) => {
            setFilter(value as FilterValue);
            setPage(1);
            resetSelection();
          }}
          options={[
            { label: 'Усі', value: 'ALL' },
            { label: 'Непрочитані', value: 'UNREAD' },
            { label: 'Прочитані', value: 'READ' },
          ]}
          style={isMobile ? { width: '100%' } : undefined}
        />
        {items.length > 0 ? (
          <Checkbox
            checked={pageAllSelected}
            indeterminate={!pageAllSelected && pageSomeSelected}
            onChange={(event) => togglePage(event.target.checked)}
          >
            Вибрати всі на сторінці
          </Checkbox>
        ) : null}
      </Flex>

      {isLoading ? (
        <Flex justify="center" style={{ padding: 48 }}>
          <Spin size="large" />
        </Flex>
      ) : items.length === 0 ? (
        <Empty description="Немає сповіщень" style={{ padding: 32 }} />
      ) : (
        <List
          loading={isFetching || isDeletingOne}
          dataSource={items}
          split={false}
          style={{ width: '100%' }}
          renderItem={(item) => {
            const unread = item.readStatus === 'UNREAD';
            const checked = selectedKeySet.has(item.id);
            const menuItems = [
              unread
                ? { key: 'read', icon: <CheckOutlined />, label: 'Прочитати' }
                : { key: 'unread', icon: <UndoOutlined />, label: 'Непрочитане' },
              { key: 'open', icon: <EyeOutlined />, label: 'Відкрити' },
              {
                key: 'delete',
                icon: <DeleteOutlined />,
                label: 'Видалити',
                danger: true,
              },
            ];

            return (
              <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => void openNotification(item)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      void openNotification(item);
                    }
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'flex-start',
                    padding: isMobile ? '12px 12px' : '14px 16px',
                    borderRadius: 12,
                    border: '1px solid var(--ant-color-border-secondary, #f0f0f0)',
                    background: unread
                      ? 'color-mix(in srgb, var(--ant-color-primary, #1677ff) 6%, transparent)'
                      : 'var(--ant-color-bg-container, #fff)',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                  }}
                >
                  <Checkbox
                    checked={checked}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) => toggleKey(item.id, event.target.checked)}
                    style={{ marginTop: 2 }}
                  />

                  <Flex vertical gap={6} style={{ flex: 1, minWidth: 0 }}>
                    <Flex align="center" justify="space-between" gap={8} wrap>
                      <Flex align="center" gap={8} wrap>
                        <Tag color={unread ? 'blue' : 'success'} style={{ marginInlineEnd: 0 }}>
                          {unread ? 'Непрочитане' : 'Прочитано'}
                        </Tag>
                        <Tag
                          color={notificationTypeTagColor(item.type)}
                          style={{ marginInlineEnd: 0 }}
                        >
                          {notificationTypeLabel(item.type)}
                        </Tag>
                      </Flex>
                      <Flex align="center" gap={4} onClick={(event) => event.stopPropagation()}>
                        <Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                          {formatDate(item.createdAt)}
                        </Text>
                        <Dropdown
                          trigger={['click']}
                          menu={{
                            items: menuItems,
                            onClick: ({ key }) => {
                              if (key === 'read') void setStatus(item, 'READ');
                              if (key === 'unread') void setStatus(item, 'UNREAD');
                              if (key === 'open') void openNotification(item);
                              if (key === 'delete') void onDeleteOne(item);
                            },
                          }}
                        >
                          <Button
                            type="text"
                            size="small"
                            icon={<EllipsisOutlined />}
                            aria-label={`Дії для сповіщення ${notificationTypeLabel(item.type)}`}
                          />
                        </Dropdown>
                      </Flex>
                    </Flex>

                    <Text
                      strong={unread}
                      style={{
                        display: 'block',
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                        lineHeight: 1.45,
                      }}
                    >
                      {item.text}
                    </Text>
                  </Flex>
                </div>
              </List.Item>
            );
          }}
        />
      )}

      {totalCount > DEFAULT_TABLE_PAGE_SIZE ? (
        <Flex justify={isMobile ? 'center' : 'flex-end'}>
          <Pagination
            current={page}
            pageSize={DEFAULT_TABLE_PAGE_SIZE}
            total={totalCount}
            onChange={(nextPage) => {
              setPage(nextPage);
              resetSelection();
            }}
            showSizeChanger={false}
            size={isMobile ? 'small' : undefined}
          />
        </Flex>
      ) : null}
    </Flex>
  );
};
