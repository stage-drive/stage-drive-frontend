import { useEffect } from 'react';
import { Alert, Form, Input, InputNumber, Modal } from 'antd';

interface TheoryLessonValues {
  topic: string;
  durationMin: number;
}

interface EditTheoryLessonModalProps {
  open: boolean;
  isSending: boolean;
  topic?: string;
  durationMin?: number;
  onClose: () => void;
  onSubmit: (body: { topic: string; durationMin: number }) => void;
}

export const EditTheoryLessonModal = ({
  open,
  isSending,
  topic,
  durationMin = 90,
  onClose,
  onSubmit,
}: EditTheoryLessonModalProps) => {
  const [form] = Form.useForm<TheoryLessonValues>();

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      topic,
      durationMin,
    });
  }, [durationMin, form, open, topic]);

  return (
    <Modal
      centered
      title="Редагувати теоретичне заняття"
      open={open}
      okText="Зберегти"
      cancelText="Скасувати"
      confirmLoading={isSending}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() =>
        void form.validateFields().then((values) =>
          onSubmit({
            topic: values.topic.trim(),
            durationMin: values.durationMin,
          }),
        )
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="Тут змінюються тема і тривалість"
          description="Аудиторію в цій формі змінити не можна. Відео для самостійного перегляду додається в матеріали уроку курсу."
        />
        <Form.Item
          label="Тема"
          name="topic"
          rules={[{ required: true, whitespace: true, message: 'Вкажіть тему' }]}
        >
          <Input maxLength={200} />
        </Form.Item>
        <Form.Item
          label="Тривалість, хв"
          name="durationMin"
          rules={[
            { required: true, message: 'Вкажіть тривалість' },
            { type: 'number', min: 15, max: 240, message: 'Від 15 до 240 хвилин' },
          ]}
        >
          <InputNumber min={15} max={240} step={15} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
