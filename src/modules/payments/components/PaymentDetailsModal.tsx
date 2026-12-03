import { Alert, App, Button, Descriptions, Flex, Modal, Skeleton, Tag } from 'antd';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import {
  useGetPaymentQuery,
  useUpdatePaymentStatusMutation,
  type PaymentRecord,
} from '@/store/api/endpoints/paymentsApi';

interface PaymentDetailsModalProps {
  paymentId: string | null;
  canManage?: boolean;
  onClose: () => void;
  onEdit?: (paymentId: string) => void;
}

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString('uk-UA') : '—';

export const PaymentDetailsModal = ({
  paymentId,
  canManage = false,
  onClose,
  onEdit,
}: PaymentDetailsModalProps) => {
  const { message } = App.useApp();
  const { data, isLoading, isError, refetch } = useGetPaymentQuery(paymentId ?? '', {
    skip: !paymentId,
  });
  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdatePaymentStatusMutation();

  const markPaid = async (payment: PaymentRecord) => {
    try {
      await updateStatus({
        id: payment.id,
        body: { status: 'PAID', paidAt: new Date().toISOString() },
      }).unwrap();
      message.success('Позначено як оплачено');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося змінити статус'));
    }
  };

  return (
    <Modal
      centered
      title="Деталі оплати"
      open={Boolean(paymentId)}
      onCancel={onClose}
      footer={
        <Flex justify="space-between" gap={8} wrap>
          <Button onClick={onClose}>Закрити</Button>
          {canManage && data ? (
            <Flex gap={8} wrap>
              {data.status === 'NOT_PAID' ? (
                <Button loading={isUpdatingStatus} onClick={() => void markPaid(data)}>
                  Позначити оплаченим
                </Button>
              ) : null}
              {onEdit ? (
                <Button
                  type="primary"
                  onClick={() => {
                    onClose();
                    onEdit(data.id);
                  }}
                >
                  Редагувати
                </Button>
              ) : null}
            </Flex>
          ) : null}
        </Flex>
      }
      destroyOnHidden
      width={560}
    >
      {isLoading ? <Skeleton active paragraph={{ rows: 5 }} /> : null}
      {isError ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити оплату"
          action={
            <Button size="small" onClick={() => void refetch()}>
              Повторити
            </Button>
          }
        />
      ) : null}
      {data ? (
        <Descriptions column={1} size="small" bordered>
          <Descriptions.Item label="Призначення">{data.purpose}</Descriptions.Item>
          <Descriptions.Item label="Сума">
            {data.amount} {data.currency}
          </Descriptions.Item>
          <Descriptions.Item label="Статус">
            <Tag color={PAYMENT_STATUS_COLORS[data.status]}>
              {PAYMENT_STATUS_LABELS[data.status]}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Студент">
            {data.student
              ? `${data.student.lastName} ${data.student.firstName}`
              : data.studentId}
          </Descriptions.Item>
          <Descriptions.Item label="Дата оплати">{formatDate(data.paidAt)}</Descriptions.Item>
          <Descriptions.Item label="Коментар">{data.comment || '—'}</Descriptions.Item>
          <Descriptions.Item label="Створено">{formatDate(data.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="Оновлено">{formatDate(data.updatedAt)}</Descriptions.Item>
        </Descriptions>
      ) : null}
    </Modal>
  );
};
