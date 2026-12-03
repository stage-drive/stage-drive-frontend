import { Form, Input, Modal } from 'antd';

interface CancelLessonModalProps {
  open: boolean;
  isSending: boolean;
  title?: string;
  onClose: () => void;
  onSubmit: (reason?: string) => void;
}

export const CancelLessonModal = ({
  open,
  isSending,
  title = 'Скасувати заняття',
  onClose,
  onSubmit,
}: CancelLessonModalProps) => {
  const [form] = Form.useForm<{ reason?: string }>();

  return (
    <Modal
      centered
      title={title}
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
        void form.validateFields().then((values) => onSubmit(values.reason?.trim() || undefined))
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item label="Причина (необовʼязково)" name="reason" rules={[{ max: 500 }]}>
          <Input.TextArea rows={3} placeholder="Наприклад: викладач захворів" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
