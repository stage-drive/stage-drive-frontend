import { useState } from 'react';
import { Alert, Flex, Input, Select, Table, Tag } from 'antd';
import { PaymentRowActions } from '@/modules/payments/components/PaymentRowActions';
import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import {
  useGetPaymentRecordsQuery,
  type PaymentStatus,
} from '@/store/api/endpoints/paymentsApi';

interface PaymentRecordsPanelProps {
  canManage?: boolean;
  onViewPayment: (paymentId: string) => void;
  onEditPayment?: (paymentId: string) => void;
  onMarkPaid?: (paymentId: string) => void;
}

export const PaymentRecordsPanel = ({
  canManage = false,
  onViewPayment,
  onEditPayment,
  onMarkPaid,
}: PaymentRecordsPanelProps) => {
  const { rowSelection } = useTableSelection();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PaymentStatus>();
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, error } = useGetPaymentRecordsQuery({
    search,
    status,
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
  });

  return (
    <Flex vertical gap={12}>
      {error ? <Alert type="error" showIcon title="Не вдалося завантажити записи оплат" /> : null}

      <Flex gap={12} wrap>
        <Input.Search
          allowClear
          placeholder="Пошук"
          style={{ maxWidth: 320 }}
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <Select
          allowClear
          placeholder="Статус"
          style={{ minWidth: 160 }}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={[
            { value: 'PAID', label: PAYMENT_STATUS_LABELS.PAID },
            { value: 'NOT_PAID', label: PAYMENT_STATUS_LABELS.NOT_PAID },
          ]}
        />
      </Flex>

      <Table
        rowKey="id"
        rowSelection={rowSelection}
        loading={isLoading || isFetching}
        dataSource={data?.payments ?? []}
        pagination={{
          current: page,
          pageSize: DEFAULT_TABLE_PAGE_SIZE,
          total: data?.pagination.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        columns={[
          {
            title: 'Студент',
            key: 'student',
            render: (_, row) =>
              row.student
                ? `${row.student.lastName} ${row.student.firstName}`
                : row.studentId,
          },
          { title: 'Призначення', dataIndex: 'purpose' },
          {
            title: 'Сума',
            key: 'amount',
            render: (_, row) => `${row.amount} ${row.currency}`,
          },
          {
            title: 'Статус',
            dataIndex: 'status',
            render: (value: PaymentStatus) => (
              <Tag color={PAYMENT_STATUS_COLORS[value]}>
                {PAYMENT_STATUS_LABELS[value]}
              </Tag>
            ),
          },
          {
            title: 'Дата оплати',
            dataIndex: 'paidAt',
            render: (value: string | null) =>
              value ? new Date(value).toLocaleDateString('uk-UA') : '—',
          },
          {
            title: 'Дії',
            key: 'actions',
            width: 80,
            render: (_, row) => (
              <PaymentRowActions
                label={row.purpose}
                canManage={canManage}
                canMarkPaid={canManage && row.status === 'NOT_PAID'}
                onView={() => onViewPayment(row.id)}
                onEdit={() => onEditPayment?.(row.id)}
                onMarkPaid={() => onMarkPaid?.(row.id)}
              />
            ),
          },
        ]}
      />
    </Flex>
  );
};
