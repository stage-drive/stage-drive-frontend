import { useState } from 'react';
import { Alert, Flex, Grid, Input, List, Pagination, Table, Typography, theme } from 'antd';
import type { TableColumnsType } from 'antd';
import { PaymentRowActions } from '@/modules/payments/components/PaymentRowActions';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import {
  useGetPaymentHistoryQuery,
  type PaymentHistoryItem,
} from '@/store/api/endpoints/paymentsApi';

const { Text } = Typography;

interface PaymentHistoryPanelProps {
  canManage?: boolean;
  onViewPayment: (paymentId: string) => void;
  onEditPayment?: (paymentId: string) => void;
}

const actionLabel = (action: string) => {
  const map: Record<string, string> = {
    CREATED: 'Створено',
    UPDATED: 'Оновлено',
    STATUS_CHANGED: 'Змінено статус',
    STATUS_UPDATED: 'Змінено статус',
    DELETED: 'Видалено',
  };
  return map[action] ?? action;
};

export const PaymentHistoryPanel = ({
  canManage = false,
  onViewPayment,
  onEditPayment,
}: PaymentHistoryPanelProps) => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, error } = useGetPaymentHistoryQuery({
    search,
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
  });

  const history = data?.history ?? [];
  const total = data?.pagination.total ?? 0;

  const rowActions = (row: PaymentHistoryItem) => (
    <PaymentRowActions
      label={row.paymentId}
      canManage={canManage}
      onView={() => onViewPayment(row.paymentId)}
      onEdit={() => onEditPayment?.(row.paymentId)}
    />
  );

  const desktopColumns: TableColumnsType<PaymentHistoryItem> = [
    {
      title: 'Дата',
      dataIndex: 'createdAt',
      render: (value: string) => new Date(value).toLocaleString('uk-UA'),
    },
    {
      title: 'Дія',
      dataIndex: 'action',
      render: (value: string) => actionLabel(value),
    },
    {
      title: 'Хто змінив',
      key: 'changedBy',
      responsive: ['md'],
      render: (_, row) =>
        row.changedBy ? `${row.changedBy.lastName} ${row.changedBy.firstName}` : '—',
    },
    {
      title: 'Коментар',
      dataIndex: 'comment',
      responsive: ['lg'],
      ellipsis: true,
      render: (value: string | null | undefined) => value || '—',
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 80,
      render: (_, row) => rowActions(row),
    },
  ];

  return (
    <Flex vertical gap={12}>
      {error ? <Alert type="error" showIcon title="Не вдалося завантажити історію оплат" /> : null}

      <Input.Search
        allowClear
        placeholder="Пошук в історії"
        style={{ maxWidth: 320 }}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
      />

      {isMobile ? (
        <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
          <List
            loading={isLoading || isFetching}
            split={false}
            dataSource={history}
            locale={{ emptyText: 'Історія порожня' }}
            renderItem={(row) => (
              <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                <div
                  style={{
                    width: '100%',
                    minWidth: 0,
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: `1px solid ${token.colorBorderSecondary}`,
                    background: token.colorBgContainer,
                    boxSizing: 'border-box',
                  }}
                >
                  <Flex justify="space-between" gap={8} align="flex-start">
                    <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
                      <Text strong>{actionLabel(row.action)}</Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {new Date(row.createdAt).toLocaleString('uk-UA')}
                      </Text>
                      {row.changedBy ? (
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {row.changedBy.lastName} {row.changedBy.firstName}
                        </Text>
                      ) : null}
                      {row.comment ? (
                        <Text type="secondary" style={{ fontSize: 12, wordBreak: 'break-word' }}>
                          {row.comment}
                        </Text>
                      ) : null}
                    </Flex>
                    {rowActions(row)}
                  </Flex>
                </div>
              </List.Item>
            )}
          />
          {total > DEFAULT_TABLE_PAGE_SIZE ? (
            <Flex justify="center">
              <Pagination
                current={page}
                pageSize={DEFAULT_TABLE_PAGE_SIZE}
                total={total}
                size="small"
                showSizeChanger={false}
                onChange={setPage}
              />
            </Flex>
          ) : null}
        </Flex>
      ) : (
        <Table
          rowKey="id"
          tableLayout="fixed"
          rowSelection={rowSelection}
          loading={isLoading || isFetching}
          dataSource={history}
          pagination={{
            current: page,
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            total,
            onChange: setPage,
            showSizeChanger: false,
          }}
          columns={desktopColumns}
        />
      )}
    </Flex>
  );
};