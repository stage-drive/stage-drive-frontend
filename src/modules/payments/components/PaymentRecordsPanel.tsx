import { useState } from 'react';
import { Alert, Flex, Grid, Input, List, Pagination, Select, Table, Tag, Typography, theme } from 'antd';
import type { TableColumnsType } from 'antd';
import { PaymentRowActions } from '@/modules/payments/components/PaymentRowActions';
import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import {
  useGetPaymentRecordsQuery,
  type PaymentRecord,
  type PaymentStatus,
} from '@/store/api/endpoints/paymentsApi';

const { Text } = Typography;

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
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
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

  const payments = data?.payments ?? [];
  const total = data?.pagination.total ?? 0;

  const rowActions = (row: PaymentRecord) => (
    <PaymentRowActions
      label={row.purpose}
      canManage={canManage}
      canMarkPaid={canManage && row.status === 'NOT_PAID'}
      onView={() => onViewPayment(row.id)}
      onEdit={() => onEditPayment?.(row.id)}
      onMarkPaid={() => onMarkPaid?.(row.id)}
    />
  );

  const desktopColumns: TableColumnsType<PaymentRecord> = [
    {
      title: 'Студент',
      key: 'student',
      ellipsis: true,
      render: (_, row) =>
        row.student ? `${row.student.lastName} ${row.student.firstName}` : row.studentId,
    },
    { title: 'Призначення', dataIndex: 'purpose', ellipsis: true },
    {
      title: 'Сума',
      key: 'amount',
      responsive: ['md'],
      render: (_, row) => `${row.amount} ${row.currency}`,
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      render: (value: PaymentStatus) => (
        <Tag color={PAYMENT_STATUS_COLORS[value]}>{PAYMENT_STATUS_LABELS[value]}</Tag>
      ),
    },
    {
      title: 'Дата оплати',
      dataIndex: 'paidAt',
      responsive: ['lg'],
      render: (value: string | null) =>
        value ? new Date(value).toLocaleDateString('uk-UA') : '—',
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

      {isMobile ? (
        <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
          <List
            loading={isLoading || isFetching}
            split={false}
            dataSource={payments}
            locale={{ emptyText: 'Записів оплат не знайдено' }}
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
                      <Text strong style={{ wordBreak: 'break-word' }}>
                        {row.student
                          ? `${row.student.lastName} ${row.student.firstName}`
                          : row.studentId}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12, wordBreak: 'break-word' }}>
                        {row.purpose}
                      </Text>
                      <Flex gap={6} wrap align="center">
                        <Text style={{ fontSize: 13 }}>
                          {row.amount} {row.currency}
                        </Text>
                        <Tag color={PAYMENT_STATUS_COLORS[row.status]} style={{ marginInlineEnd: 0 }}>
                          {PAYMENT_STATUS_LABELS[row.status]}
                        </Tag>
                      </Flex>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {row.paidAt
                          ? new Date(row.paidAt).toLocaleDateString('uk-UA')
                          : '—'}
                      </Text>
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
          dataSource={payments}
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