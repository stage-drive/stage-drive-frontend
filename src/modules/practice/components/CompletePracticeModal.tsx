import { Form, Input, Modal } from 'antd';

interface CompletePracticeModalProps {
  open: boolean;
  isSending: boolean;
  onClose: () => void;
  onSubmit: (comment?: string) => void;
}

export const CompletePracticeModal = ({
  open,
  isSending,
  onClose,
  onSubmit,
}: CompletePracticeModalProps) => {
  const [form] = Form.useForm<{ comment?: string }>();

  return (
    <Modal
      centered
      title="Завершити заняття"
      open={open}
      okText="Завершити заняття"
      cancelText="Назад"
      confirmLoading={isSending}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() =>
        void form.validateFields().then((values) => onSubmit(values.comment?.trim() || undefined))
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item label="Коментар інструктора" name="comment" rules={[{ max: 500 }]}>
          <Input.TextArea rows={3} placeholder="Як пройшло заняття" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
