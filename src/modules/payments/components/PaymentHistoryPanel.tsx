import { useState } from 'react';
import { Alert, Flex, Input, Table } from 'antd';
import { PaymentRowActions } from '@/modules/payments/components/PaymentRowActions';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { useGetPaymentHistoryQuery } from '@/store/api/endpoints/paymentsApi';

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
  const { rowSelection } = useTableSelection();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, error } = useGetPaymentHistoryQuery({
    search,
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
  });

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

      <Table
        rowKey="id"
        rowSelection={rowSelection}
        loading={isLoading || isFetching}
        dataSource={data?.history ?? []}
        pagination={{
          current: page,
          pageSize: DEFAULT_TABLE_PAGE_SIZE,
          total: data?.pagination.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        columns={[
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
            render: (_, row) =>
              row.changedBy
                ? `${row.changedBy.lastName} ${row.changedBy.firstName}`
                : '—',
          },
          {
            title: 'Коментар',
            dataIndex: 'comment',
            render: (value: string | null | undefined) => value || '—',
          },
          {
            title: 'Дії',
            key: 'actions',
            width: 80,
            render: (_, row) => (
              <PaymentRowActions
                label={row.paymentId}
                canManage={canManage}
                onView={() => onViewPayment(row.paymentId)}
                onEdit={() => onEditPayment?.(row.paymentId)}
              />
            ),
          },
        ]}
      />
    </Flex>
  );
};
