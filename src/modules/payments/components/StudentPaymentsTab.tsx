import { useState } from 'react';
import { Alert, App, Button, Empty, Flex, Skeleton, Table, Tag, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  CreatePaymentModal,
  type CreatePaymentFormValues,
} from '@/modules/payments/components/CreatePaymentModal';
import { EditPaymentModal } from '@/modules/payments/components/EditPaymentModal';
import { PaymentDetailsModal } from '@/modules/payments/components/PaymentDetailsModal';
import { PaymentRowActions } from '@/modules/payments/components/PaymentRowActions';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import {
  useCreatePaymentMutation,
  useGetStudentPaymentsQuery,
  useUpdatePaymentStatusMutation,
} from '@/store/api/endpoints/paymentsApi';

const { Text } = Typography;

interface StudentPaymentsTabProps {
  studentId: string;
  mode?: 'manage' | 'view';
}

export const StudentPaymentsTab = ({
  studentId,
  mode = 'view',
}: StudentPaymentsTabProps) => {
  const { message } = App.useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [viewPaymentId, setViewPaymentId] = useState<string | null>(null);
  const [editPaymentId, setEditPaymentId] = useState<string | null>(null);
  const { data, isLoading, isError } = useGetStudentPaymentsQuery(studentId, {
    skip: !studentId,
  });
  const [createPayment, { isLoading: isCreating }] = useCreatePaymentMutation();
  const [updateStatus] = useUpdatePaymentStatusMutation();
  const { rowSelection } = useTableSelection();
  const canManage = mode === 'manage';

  const onCreate = async (values: CreatePaymentFormValues) => {
    try {
      await createPayment({
        studentId,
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

  if (isLoading) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (isError || !data) return <Alert type="error" showIcon title="Не вдалося завантажити оплати" />;

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Text>
          Актуальний статус:{' '}
          <Tag color={PAYMENT_STATUS_COLORS[data.status]}>
            {PAYMENT_STATUS_LABELS[data.status]}
          </Tag>
        </Text>
        {canManage ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsOpen(true)}>
            Додати оплату
          </Button>
        ) : null}
      </Flex>

      {data.payments.length === 0 ? (
        <Empty description="Немає даних про оплату" />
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
            {
              title: 'Коментар',
              dataIndex: 'comment',
              render: (value: string | null | undefined) => value || '—',
            },
            {
              title: 'Дії',
              key: 'actions',
              width: 80,
              render: (_: unknown, row: (typeof data.payments)[number]) => (
                <PaymentRowActions
                  label={row.purpose}
                  canManage={canManage}
                  canMarkPaid={canManage && row.status === 'NOT_PAID'}
                  onView={() => setViewPaymentId(row.id)}
                  onEdit={() => setEditPaymentId(row.id)}
                  onMarkPaid={() => {
                    void updateStatus({
                      id: row.id,
                      body: { status: 'PAID' },
                    })
                      .unwrap()
                      .then(() => message.success('Позначено як оплачено'))
                      .catch((err: unknown) =>
                        message.error(getApiErrorMessage(err, 'Не вдалося змінити статус')),
                      );
                  }}
                />
              ),
            },
          ]}
        />
      )}

      {canManage ? (
        <CreatePaymentModal
          open={isOpen}
          isSending={isCreating}
          fixedStudentId={studentId}
          onClose={() => setIsOpen(false)}
          onSubmit={onCreate}
        />
      ) : null}

      <PaymentDetailsModal
        paymentId={viewPaymentId}
        canManage={canManage}
        onClose={() => setViewPaymentId(null)}
        onEdit={(paymentId) => setEditPaymentId(paymentId)}
      />

      <EditPaymentModal paymentId={editPaymentId} onClose={() => setEditPaymentId(null)} />
    </Flex>
  );
};
