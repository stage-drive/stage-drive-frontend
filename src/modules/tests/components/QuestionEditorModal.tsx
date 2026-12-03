import { Button, Checkbox, Form, Input, Modal, Radio, Select, Space } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { QUESTION_TYPE_LABELS } from '@/modules/tests/constants';
import type {
  CreateQuestionRequest,
  QuestionType,
  TestQuestion,
  UpdateQuestionRequest,
} from '@/store/api/endpoints/testsApi';

interface QuestionFormValues {
  text: string;
  type: QuestionType;
  options: Array<{ text: string; isCorrect: boolean }>;
  trueFalseCorrect?: 'true' | 'false';
}

interface QuestionEditorModalProps {
  open: boolean;
  isSending: boolean;
  question?: TestQuestion | null;
  onClose: () => void;
  onSubmit: (body: CreateQuestionRequest | UpdateQuestionRequest) => void;
}

const defaultOptions = () => [
  { text: '', isCorrect: true },
  { text: '', isCorrect: false },
];

export const QuestionEditorModal = ({
  open,
  isSending,
  question,
  onClose,
  onSubmit,
}: QuestionEditorModalProps) => {
  const [form] = Form.useForm<QuestionFormValues>();
  const type = Form.useWatch('type', form) ?? 'SINGLE_CHOICE';

  const buildBody = (values: QuestionFormValues): CreateQuestionRequest => {
    if (values.type === 'TRUE_FALSE') {
      const yesCorrect = values.trueFalseCorrect === 'true';
      return {
        text: values.text.trim(),
        type: values.type,
        options: [
          { text: 'Так', isCorrect: yesCorrect },
          { text: 'Ні', isCorrect: !yesCorrect },
        ],
      };
    }

    return {
      text: values.text.trim(),
      type: values.type,
      options: values.options.map((option) => ({
        text: option.text.trim(),
        isCorrect: Boolean(option.isCorrect),
      })),
    };
  };

  return (
    <Modal
      centered
      title={question ? 'Редагувати питання' : 'Додати питання'}
      open={open}
      okText="Зберегти"
      cancelText="Скасувати"
      confirmLoading={isSending}
      width={640}
      afterOpenChange={(visible) => {
        if (!visible) return;
        if (question) {
          const trueFalseCorrect =
            question.type === 'TRUE_FALSE'
              ? question.options.find((option) => option.isCorrect)?.text === 'Ні'
                ? 'false'
                : 'true'
              : undefined;
          form.setFieldsValue({
            text: question.text,
            type: question.type,
            options: question.options.map((option) => ({
              text: option.text,
              isCorrect: Boolean(option.isCorrect),
            })),
            trueFalseCorrect,
          });
        } else {
          form.setFieldsValue({
            type: 'SINGLE_CHOICE',
            options: defaultOptions(),
            trueFalseCorrect: 'true',
          });
        }
      }}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() => {
        void form.validateFields().then((values) => {
          if (values.type !== 'TRUE_FALSE') {
            const hasCorrect = values.options.some((option) => option.isCorrect);
            if (!hasCorrect) {
              form.setFields([
                {
                  name: 'options',
                  errors: ['Позначте хоча б одну правильну відповідь'],
                },
              ]);
              return;
            }
            if (
              values.type === 'SINGLE_CHOICE' &&
              values.options.filter((option) => option.isCorrect).length !== 1
            ) {
              form.setFields([
                {
                  name: 'options',
                  errors: ['Для однієї відповіді має бути рівно один правильний варіант'],
                },
              ]);
              return;
            }
          }
          onSubmit(buildBody(values));
        });
      }}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" initialValues={{ type: 'SINGLE_CHOICE' }}>
        <Form.Item
          label="Текст питання"
          name="text"
          rules={[{ required: true, message: 'Введіть питання' }]}
        >
          <Input.TextArea rows={2} />
        </Form.Item>
        <Form.Item label="Тип" name="type" rules={[{ required: true }]}>
          <Select
            options={(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((value) => ({
              value,
              label: QUESTION_TYPE_LABELS[value],
            }))}
          />
        </Form.Item>

        {type === 'TRUE_FALSE' ? (
          <Form.Item
            label="Правильна відповідь"
            name="trueFalseCorrect"
            rules={[{ required: true, message: 'Оберіть правильну відповідь' }]}
          >
            <Radio.Group
              options={[
                { value: 'true', label: 'Так' },
                { value: 'false', label: 'Ні' },
              ]}
            />
          </Form.Item>
        ) : (
          <Form.List name="options">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }} size="middle">
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} align="start" style={{ display: 'flex' }}>
                    <Form.Item
                      {...restField}
                      name={[name, 'isCorrect']}
                      valuePropName="checked"
                      style={{ marginBottom: 0 }}
                    >
                      <Checkbox />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'text']}
                      rules={[{ required: true, message: 'Текст варіанта' }]}
                      style={{ marginBottom: 0, minWidth: 360 }}
                    >
                      <Input placeholder="Варіант відповіді" />
                    </Form.Item>
                    {fields.length > 2 ? (
                      <MinusCircleOutlined onClick={() => remove(name)} />
                    ) : null}
                  </Space>
                ))}
                <Button onClick={() => add({ text: '', isCorrect: false })} icon={<PlusOutlined />}>
                  Додати варіант
                </Button>
              </Space>
            )}
          </Form.List>
        )}
      </Form>
    </Modal>
  );
};
