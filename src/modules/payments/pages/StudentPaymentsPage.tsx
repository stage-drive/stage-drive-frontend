import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Card,
  Empty,
  Flex,
  Grid,
  List,
  Pagination,
  Skeleton,
  Table,
  Tag,
  Typography,
} from 'antd';
import { DEFAULT_TABLE_PAGE_SIZE } from '@/shared/hooks/useTableSelection';
import { useGetMyPaymentsQuery } from '@/store/api/endpoints/paymentsApi';

const { Title, Text } = Typography;

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('uk-UA') : '—';

export const StudentPaymentsPage = () => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [searchParams] = useSearchParams();
  const focusPaymentId = searchParams.get('payment');
  const { data, isLoading, isError } = useGetMyPaymentsQuery();
  const payments = data?.payments ?? [];
  const focusIndex = payments.findIndex((row) => row.id === focusPaymentId);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (focusIndex >= 0) {
      setPage(Math.floor(focusIndex / DEFAULT_TABLE_PAGE_SIZE) + 1);
    }
  }, [focusIndex]);

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 5 }} />
      </Card>
    );
  }

  if (isError || !data) {
    return <Alert type="error" showIcon title="Не вдалося завантажити оплати" />;
  }

  const pagePayments = payments.slice(
    (page - 1) * DEFAULT_TABLE_PAGE_SIZE,
    page * DEFAULT_TABLE_PAGE_SIZE,
  );

  return (
    <Flex vertical gap={16} style={{ width: '100%', minWidth: 0 }}>
      <Title level={isMobile ? 4 : 3} style={{ margin: 0 }}>
        Мої оплати
      </Title>

      <Card size={isMobile ? 'small' : 'default'}>
        <Flex gap={12} wrap vertical={isMobile}>
          <Text>
            Актуальний статус:{' '}
            <Tag color={PAYMENT_STATUS_COLORS[data.status]}>
              {PAYMENT_STATUS_LABELS[data.status]}
            </Tag>
          </Text>
          {data.totalsPaid.map((total) => (
            <Text key={total.currency}>
              Сплачено: {total.amount} {total.currency}
            </Text>
          ))}
        </Flex>
      </Card>

      {payments.length === 0 ? (
        <Card>
          <Empty description="Оплат ще немає" />
        </Card>
      ) : isMobile ? (
        <Flex vertical gap={8}>
          <List
            split={false}
            dataSource={pagePayments}
            renderItem={(row) => (
              <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                <div
                  style={{
                    width: '100%',
                    minWidth: 0,
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid var(--ant-color-border-secondary, #f0f0f0)',
                    background:
                      row.id === focusPaymentId
                        ? 'color-mix(in srgb, var(--ant-color-primary, #1677ff) 8%, transparent)'
                        : 'var(--ant-color-bg-container, #fff)',
                    boxSizing: 'border-box',
                  }}
                >
                  <Flex vertical gap={6} style={{ minWidth: 0 }}>
                    <Flex justify="space-between" gap={8} align="start">
                      <Text strong style={{ wordBreak: 'break-word', minWidth: 0 }}>
                        {row.purpose}
                      </Text>
                      <Text style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {row.amount} {row.currency}
                      </Text>
                    </Flex>
                    <Flex justify="space-between" gap={8} align="center" wrap>
                      <Tag
                        color={PAYMENT_STATUS_COLORS[row.status]}
                        style={{ marginInlineEnd: 0 }}
                      >
                        {PAYMENT_STATUS_LABELS[row.status]}
                      </Tag>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {formatDate(row.paidAt)}
                      </Text>
                    </Flex>
                  </Flex>
                </div>
              </List.Item>
            )}
          />
          {payments.length > DEFAULT_TABLE_PAGE_SIZE ? (
            <Flex justify="center">
              <Pagination
                current={page}
                pageSize={DEFAULT_TABLE_PAGE_SIZE}
                total={payments.length}
                onChange={setPage}
                showSizeChanger={false}
                size="small"
              />
            </Flex>
          ) : null}
        </Flex>
      ) : (
        <Table
          rowKey="id"
          tableLayout="fixed"
          style={{ width: '100%' }}
          pagination={{
            current: page,
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            showSizeChanger: false,
            onChange: setPage,
          }}
          dataSource={payments}
          onRow={(row) => ({
            style:
              row.id === focusPaymentId
                ? { background: 'rgba(22, 119, 255, 0.08)' }
                : undefined,
          })}
          columns={[
            {
              title: 'Призначення',
              dataIndex: 'purpose',
              ellipsis: true,
            },
            {
              title: 'Сума',
              key: 'amount',
              width: 140,
              render: (_, row) => `${row.amount} ${row.currency}`,
            },
            {
              title: 'Статус',
              dataIndex: 'status',
              width: 140,
              render: (status: keyof typeof PAYMENT_STATUS_LABELS) => (
                <Tag color={PAYMENT_STATUS_COLORS[status]}>
                  {PAYMENT_STATUS_LABELS[status]}
                </Tag>
              ),
            },
            {
              title: 'Дата',
              dataIndex: 'paidAt',
              width: 120,
              render: (value: string | null) => formatDate(value),
            },
          ]}
        />
      )}
    </Flex>
  );
};
