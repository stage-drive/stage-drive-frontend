import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import { Alert, Card, Empty, Flex, Skeleton, Table, Tag, Typography } from 'antd';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { useGetMyPaymentsQuery } from '@/store/api/endpoints/paymentsApi';

const { Title, Text } = Typography;

export const StudentPaymentsPage = () => {
  const { data, isLoading, isError } = useGetMyPaymentsQuery();
  const { rowSelection } = useTableSelection();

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

  return (
    <Flex vertical gap={16}>
      <Title level={3} style={{ margin: 0 }}>
        Мої оплати
      </Title>

      <Card>
        <Flex gap={16} wrap>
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

      {data.payments.length === 0 ? (
        <Card>
          <Empty description="Оплат ще немає" />
        </Card>
      ) : (
        <Table
          rowKey="id"
          rowSelection={rowSelection}
          pagination={{
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            showSizeChanger: false,
          }}
          dataSource={data.payments}
          columns={[
            { title: 'Призначення', dataIndex: 'purpose' },
            {
              title: 'Сума',
              key: 'amount',
              render: (_, row) => `${row.amount} ${row.currency}`,
            },
            {
              title: 'Статус',
              dataIndex: 'status',
              render: (status: keyof typeof PAYMENT_STATUS_LABELS) => (
                <Tag color={PAYMENT_STATUS_COLORS[status]}>
                  {PAYMENT_STATUS_LABELS[status]}
                </Tag>
              ),
            },
            {
              title: 'Дата',
              dataIndex: 'paidAt',
              render: (value: string | null) =>
                value ? new Date(value).toLocaleDateString('uk-UA') : '—',
            },
          ]}
        />
      )}
    </Flex>
  );
};
