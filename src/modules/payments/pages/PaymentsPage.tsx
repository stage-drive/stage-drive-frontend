import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Flex,
  Grid,
  Input,
  List,
  Pagination,
  Select,
  Table,
  Tabs,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  CreatePaymentModal,
  type CreatePaymentFormValues,
} from '@/modules/payments/components/CreatePaymentModal';
import { EditPaymentModal } from '@/modules/payments/components/EditPaymentModal';
import { PaymentDetailsModal } from '@/modules/payments/components/PaymentDetailsModal';
import { PaymentHistoryPanel } from '@/modules/payments/components/PaymentHistoryPanel';
import { PaymentRecordsPanel } from '@/modules/payments/components/PaymentRecordsPanel';
import { PaymentRowActions } from '@/modules/payments/components/PaymentRowActions';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import {
  useCreatePaymentMutation,
  useGetPaymentsOverviewQuery,
  useUpdatePaymentStatusMutation,
  type PaymentOverviewItem,
  type PaymentStatus,
} from '@/store/api/endpoints/paymentsApi';
import { useGetStudentsQuery } from '@/store/api/endpoints/studentsApi';

const { Title, Text } = Typography;

export const PaymentsPage = () => {
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentFromQuery = searchParams.get('payment');
  const [isOpen, setIsOpen] = useState(false);
  const [viewPaymentId, setViewPaymentId] = useState<string | null>(paymentFromQuery);
  const [editPaymentId, setEditPaymentId] = useState<string | null>(null);
  const [status, setStatus] = useState<PaymentStatus>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, error } = useGetPaymentsOverviewQuery({
    search,
    status,
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
  });
  const { data: studentsData } = useGetStudentsQuery({ status: 'ACTIVE', limit: 100 });
  const [createPayment, { isLoading: isCreating }] = useCreatePaymentMutation();
  const [updateStatus] = useUpdatePaymentStatusMutation();

  useEffect(() => {
    if (paymentFromQuery) setViewPaymentId(paymentFromQuery);
  }, [paymentFromQuery]);

  const closePayment = () => {
    setViewPaymentId(null);
    if (!searchParams.get('payment')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('payment');
    setSearchParams(next, { replace: true });
  };

  const onCreate = async (values: CreatePaymentFormValues) => {
    try {
      await createPayment({
        studentId: values.studentId,
        amount: values.amount,
        purpose: values.purpose.trim(),
        status: values.status,
        paidAt:
          values.status === 'PAID'
            ? (values.paidAt?.toISOString() ?? new Date().toISOString())
            : undefined,
        comment: values.comment?.trim() || undefined,
      }).unwrap();
      message.success('Оплату додано');
      setIsOpen(false);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося додати оплату'));
    }
  };

  const markPaid = (paymentId: string) => {
    void updateStatus({ id: paymentId, body: { status: 'PAID' } })
      .unwrap()
      .then(() => message.success('Статус змінено на оплачено'))
      .catch((err: unknown) =>
        message.error(getApiErrorMessage(err, 'Не вдалося змінити статус')),
      );
  };

  const overviewRows = data?.students ?? [];
  const overviewTotal = data?.pagination.total ?? 0;

  const overviewColumns: TableColumnsType<PaymentOverviewItem> = [
    {
      title: 'Студент',
      key: 'student',
      ellipsis: true,
      render: (_, row) => `${row.student.lastName} ${row.student.firstName}`,
    },
    {
      title: 'Група',
      key: 'group',
      responsive: ['md'],
      render: (_, row) => row.student.group?.name ?? '—',
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      render: (value: PaymentStatus) => (
        <Tag color={PAYMENT_STATUS_COLORS[value]}>{PAYMENT_STATUS_LABELS[value]}</Tag>
      ),
    },
    {
      title: 'Остання оплата',
      key: 'current',
      responsive: ['lg'],
      ellipsis: true,
      render: (_, row) =>
        row.currentPayment
          ? `${row.currentPayment.amount} ${row.currentPayment.currency} · ${row.currentPayment.purpose}`
          : '—',
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 80,
      render: (_, row) =>
        row.currentPayment ? (
          <PaymentRowActions
            label={row.currentPayment.purpose}
            canManage
            canMarkPaid={row.currentPayment.status === 'NOT_PAID'}
            onView={() => setViewPaymentId(row.currentPayment!.id)}
            onEdit={() => setEditPaymentId(row.currentPayment!.id)}
            onMarkPaid={() => markPaid(row.currentPayment!.id)}
          />
        ) : null,
    },
  ];

  const overviewTable = isMobile ? (
    <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
      <List
        loading={isLoading || isFetching}
        split={false}
        dataSource={overviewRows}
        locale={{ emptyText: 'Студентів не знайдено' }}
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
                    {row.student.lastName} {row.student.firstName}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {row.student.group?.name ?? 'Без групи'}
                  </Text>
                  <Tag color={PAYMENT_STATUS_COLORS[row.status]} style={{ marginInlineEnd: 0, width: 'fit-content' }}>
                    {PAYMENT_STATUS_LABELS[row.status]}
                  </Tag>
                  {row.currentPayment ? (
                    <Text type="secondary" style={{ fontSize: 12, wordBreak: 'break-word' }}>
                      {row.currentPayment.amount} {row.currentPayment.currency} ·{' '}
                      {row.currentPayment.purpose}
                    </Text>
                  ) : null}
                </Flex>
                {row.currentPayment ? (
                  <PaymentRowActions
                    label={row.currentPayment.purpose}
                    canManage
                    canMarkPaid={row.currentPayment.status === 'NOT_PAID'}
                    onView={() => setViewPaymentId(row.currentPayment!.id)}
                    onEdit={() => setEditPaymentId(row.currentPayment!.id)}
                    onMarkPaid={() => markPaid(row.currentPayment!.id)}
                  />
                ) : null}
              </Flex>
            </div>
          </List.Item>
        )}
      />
      {overviewTotal > DEFAULT_TABLE_PAGE_SIZE ? (
        <Flex justify="center">
          <Pagination
            current={page}
            pageSize={DEFAULT_TABLE_PAGE_SIZE}
            total={overviewTotal}
            size="small"
            showSizeChanger={false}
            onChange={setPage}
          />
        </Flex>
      ) : null}
    </Flex>
  ) : (
    <Table
      rowKey={(row) => row.student.id}
      tableLayout="fixed"
      rowSelection={rowSelection}
      loading={isLoading || isFetching}
      dataSource={overviewRows}
      pagination={{
        current: page,
        pageSize: DEFAULT_TABLE_PAGE_SIZE,
        total: overviewTotal,
        onChange: setPage,
        showSizeChanger: false,
      }}
      columns={overviewColumns}
    />
  );

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Title level={3} style={{ margin: 0 }}>
          Оплати
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsOpen(true)}>
          Додати оплату
        </Button>
      </Flex>

      <Tabs
        items={[
          {
            key: 'overview',
            label: 'Статуси студентів',
            children: (
              <Flex vertical gap={12}>
                {error ? (
                  <Alert type="error" showIcon title="Не вдалося завантажити оплати" />
                ) : null}

                <Flex gap={12} wrap>
                  <Input.Search
                    allowClear
                    placeholder="Пошук студента"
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

                {overviewTable}
              </Flex>
            ),
          },
          {
            key: 'records',
            label: 'Записи оплат',
            children: (
              <PaymentRecordsPanel
                canManage
                onViewPayment={(paymentId) => setViewPaymentId(paymentId)}
                onEditPayment={(paymentId) => setEditPaymentId(paymentId)}
                onMarkPaid={markPaid}
              />
            ),
          },
          {
            key: 'history',
            label: 'Історія змін',
            children: (
              <PaymentHistoryPanel
                canManage
                onViewPayment={(paymentId) => setViewPaymentId(paymentId)}
                onEditPayment={(paymentId) => setEditPaymentId(paymentId)}
              />
            ),
          },
        ]}
      />

      <CreatePaymentModal
        open={isOpen}
        isSending={isCreating}
        studentOptions={(studentsData?.students ?? []).map((student) => ({
          value: student.id,
          label: `${student.lastName} ${student.firstName}`,
        }))}
        onClose={() => setIsOpen(false)}
        onSubmit={onCreate}
      />

      <PaymentDetailsModal
        paymentId={viewPaymentId}
        canManage
        onClose={closePayment}
        onEdit={(paymentId) => setEditPaymentId(paymentId)}
      />

      <EditPaymentModal paymentId={editPaymentId} onClose={() => setEditPaymentId(null)} />
    </Flex>
  );
};
