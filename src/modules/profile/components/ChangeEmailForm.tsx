import { Button, Form, Input } from 'antd';

export interface ChangeEmailFormValues {
  newEmail: string;
  currentPassword: string;
}

interface ChangeEmailFormProps {
  onSubmit: (values: ChangeEmailFormValues) => void;
  isSending: boolean;
}

export const ChangeEmailForm = ({ onSubmit, isSending }: ChangeEmailFormProps) => {
  const [form] = Form.useForm<ChangeEmailFormValues>();

  return (
    <Form form={form} layout="vertical" onFinish={onSubmit}>
      <Form.Item
        label="Новий email"
        name="newEmail"
        rules={[
          { required: true, message: 'Введіть новий email' },
          { type: 'email', message: 'Некоректний email' },
        ]}
      >
        <Input />
      </Form.Item>
      <Form.Item
        label="Поточний пароль"
        name="currentPassword"
        rules={[{ required: true, message: 'Введіть пароль' }]}
      >
        <Input.Password />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={isSending}>
        Надіслати підтвердження
      </Button>
    </Form>
  );
};
