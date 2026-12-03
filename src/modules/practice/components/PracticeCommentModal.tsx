import { Form, Input, Modal } from 'antd';

interface PracticeCommentModalProps {
  open: boolean;
  isSending: boolean;
  onClose: () => void;
  onSubmit: (comment: string) => void;
}

export const PracticeCommentModal = ({
  open,
  isSending,
  onClose,
  onSubmit,
}: PracticeCommentModalProps) => {
  const [form] = Form.useForm<{ comment: string }>();

  return (
    <Modal
      centered
      title="Коментар до заняття"
      open={open}
      okText="Зберегти"
      cancelText="Назад"
      confirmLoading={isSending}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() => void form.validateFields().then((values) => onSubmit(values.comment.trim()))}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="Коментар"
          name="comment"
          rules={[
            { required: true, message: 'Вкажіть коментар' },
            { max: 500, message: 'Максимум 500 символів' },
          ]}
        >
          <Input.TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
