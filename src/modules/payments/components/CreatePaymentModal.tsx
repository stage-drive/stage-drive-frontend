import { DatePicker, Form, Input, InputNumber, Modal, Select } from 'antd';
import type { Dayjs } from 'dayjs';
import { PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import type { PaymentStatus } from '@/store/api/endpoints/paymentsApi';

export interface CreatePaymentFormValues {
  studentId: string;
  amount: number;
  purpose: string;
  status: PaymentStatus;
  paidAt?: Dayjs;
  comment?: string;
}

interface CreatePaymentModalProps {
  open: boolean;
  isSending: boolean;
  /** Якщо передано — поле студента приховане і підставляється автоматично. */
  fixedStudentId?: string;
  studentOptions?: Array<{ value: string; label: string }>;
  onClose: () => void;
  onSubmit: (values: CreatePaymentFormValues) => void;
}

export const CreatePaymentModal = ({
  open,
  isSending,
  fixedStudentId,
  studentOptions = [],
  onClose,
  onSubmit,
}: CreatePaymentModalProps) => {
  const [form] = Form.useForm<CreatePaymentFormValues>();

  return (
    <Modal
      centered
      title="Додати оплату"
      open={open}
      okText="Зберегти"
      cancelText="Скасувати"
      confirmLoading={isSending}
      afterOpenChange={(visible) => {
        if (visible) {
          form.setFieldsValue({
            status: 'PAID',
            studentId: fixedStudentId,
          });
        }
      }}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() => void form.validateFields().then(onSubmit)}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" initialValues={{ status: 'PAID' }}>
        {!fixedStudentId ? (
          <Form.Item
            label="Студент"
            name="studentId"
            rules={[{ required: true, message: 'Оберіть студента' }]}
          >
            <Select showSearch optionFilterProp="label" options={studentOptions} />
          </Form.Item>
        ) : (
          <Form.Item name="studentId" hidden>
            <Input />
          </Form.Item>
        )}
        <Form.Item
          label="Сума"
          name="amount"
          rules={[{ required: true, message: 'Вкажіть суму' }]}
        >
          <InputNumber min={0} style={{ width: '100%' }} addonAfter="UAH" />
        </Form.Item>
        <Form.Item
          label="Призначення"
          name="purpose"
          rules={[{ required: true, message: 'Вкажіть призначення' }, { max: 255 }]}
        >
          <Input placeholder="Курс теорії, категорія B" />
        </Form.Item>
        <Form.Item label="Статус" name="status" rules={[{ required: true }]}>
          <Select
            options={[
              { value: 'PAID', label: PAYMENT_STATUS_LABELS.PAID },
              { value: 'NOT_PAID', label: PAYMENT_STATUS_LABELS.NOT_PAID },
            ]}
          />
        </Form.Item>
        <Form.Item label="Дата оплати" name="paidAt">
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Коментар" name="comment" rules={[{ max: 1000 }]}>
          <Input.TextArea rows={2} placeholder="Готівка, квитанція №…" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
