import { useEffect } from 'react';
import { Alert, App, Button, DatePicker, Form, Input, InputNumber, Modal, Skeleton } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useGetPaymentQuery,
  useUpdatePaymentMutation,
  type UpdatePaymentRequest,
} from '@/store/api/endpoints/paymentsApi';

interface EditPaymentFormValues {
  amount: number;
  purpose: string;
  paidAt?: Dayjs | null;
  comment?: string | null;
  currency?: string;
}

interface EditPaymentModalProps {
  paymentId: string | null;
  onClose: () => void;
}

export const EditPaymentModal = ({ paymentId, onClose }: EditPaymentModalProps) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<EditPaymentFormValues>();
  const { data, isLoading, isError, refetch } = useGetPaymentQuery(paymentId ?? '', {
    skip: !paymentId,
  });
  const [updatePayment, { isLoading: isSending }] = useUpdatePaymentMutation();

  useEffect(() => {
    if (!paymentId || !data) return;
    form.setFieldsValue({
      amount: Number(data.amount),
      purpose: data.purpose,
      currency: data.currency,
      paidAt: data.paidAt ? dayjs(data.paidAt) : null,
      comment: data.comment ?? undefined,
    });
  }, [paymentId, data, form]);

  const onSubmit = async (values: EditPaymentFormValues) => {
    if (!paymentId) return;
    const body: UpdatePaymentRequest = {
      amount: values.amount,
      purpose: values.purpose.trim(),
      currency: values.currency?.trim() || undefined,
      paidAt: values.paidAt ? values.paidAt.toISOString() : undefined,
      comment: values.comment?.trim() ? values.comment.trim() : null,
    };
    try {
      await updatePayment({ id: paymentId, body }).unwrap();
      message.success('Оплату оновлено');
      onClose();
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося оновити оплату'));
    }
  };

  return (
    <Modal
      centered
      title="Редагувати оплату"
      open={Boolean(paymentId)}
      okText="Зберегти"
      cancelText="Скасувати"
      confirmLoading={isSending}
      okButtonProps={{ disabled: isLoading || isError || !data }}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() => void form.validateFields().then((values) => void onSubmit(values))}
      destroyOnHidden
    >
      {isLoading ? <Skeleton active paragraph={{ rows: 4 }} /> : null}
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
        <Form form={form} layout="vertical">
          <Form.Item
            label="Сума"
            name="amount"
            rules={[{ required: true, message: 'Вкажіть суму' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} addonAfter="UAH" />
          </Form.Item>
          <Form.Item name="currency" hidden>
            <Input />
          </Form.Item>
          <Form.Item
            label="Призначення"
            name="purpose"
            rules={[{ required: true, message: 'Вкажіть призначення' }, { max: 255 }]}
          >
            <Input />
          </Form.Item>
          <Form.Item label="Дата оплати" name="paidAt">
            <DatePicker style={{ width: '100%' }} allowClear />
          </Form.Item>
          <Form.Item label="Коментар" name="comment" rules={[{ max: 1000 }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      ) : null}
    </Modal>
  );
};
