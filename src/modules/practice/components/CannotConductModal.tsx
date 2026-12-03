import { Alert, Form, Input, Modal, Select } from 'antd';
import { CANNOT_CONDUCT_REASONS } from '@/modules/practice/constants';
import type { PracticeCancelReason } from '@/store/api/endpoints/lessonsApi';

interface CannotConductValues {
  reason: PracticeCancelReason;
  comment?: string;
}

interface CannotConductModalProps {
  open: boolean;
  isSending: boolean;
  onClose: () => void;
  onSubmit: (body: { reason: string; cancelReason: PracticeCancelReason }) => void;
}

export const CannotConductModal = ({
  open,
  isSending,
  onClose,
  onSubmit,
}: CannotConductModalProps) => {
  const [form] = Form.useForm<CannotConductValues>();
  const reason = Form.useWatch('reason', form);

  return (
    <Modal
      centered
      title="Не можу провести заняття"
      open={open}
      okText="Скасувати заняття"
      okButtonProps={{ danger: true }}
      cancelText="Назад"
      confirmLoading={isSending}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() =>
        void form.validateFields().then((values) => {
          const label =
            CANNOT_CONDUCT_REASONS.find((item) => item.value === values.reason)?.label ??
            values.reason;
          const comment = values.comment?.trim();
          onSubmit({
            cancelReason: values.reason,
            reason: comment ? `${label}. ${comment}` : label,
          });
        })
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        {reason === 'CAR_BREAKDOWN' ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title="Поломка автомобіля"
            description="Майбутні заняття на це авто скасовуються, нові слоти на нього не створюються. Години студенту не зараховуються."
          />
        ) : null}
        <Form.Item
          label="Причина"
          name="reason"
          rules={[{ required: true, message: 'Оберіть причину' }]}
        >
          <Select
            placeholder="Оберіть причину"
            options={CANNOT_CONDUCT_REASONS.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
          />
        </Form.Item>
        <Form.Item
          label="Коментар"
          name="comment"
          rules={[
            { max: 500, message: 'Максимум 500 символів' },
            {
              validator: (_, value: string | undefined) => {
                if (reason === 'OTHER' && !value?.trim()) {
                  return Promise.reject(new Error('Опишіть причину'));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <Input.TextArea rows={3} placeholder="Що сталося" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
