import { useEffect } from 'react';
import { Form, Input, InputNumber, Modal, Select } from 'antd';
import {
  DEFAULT_MAX_ATTEMPTS,
  DEFAULT_PASSING_SCORE,
} from '@/modules/tests/constants';
import { useGetCourseQuery } from '@/store/api/endpoints/coursesApi';
import type { CreateTestRequest } from '@/store/api/endpoints/testsApi';

export interface CreateTestFormValues {
  name: string;
  description?: string;
  courseId: string;
  lessonId: string;
  passingScore: number;
  maxAttempts: number;
  timeLimitMinutes?: number | null;
}

export type CreateTestSubmitValues = CreateTestRequest & {
  courseId: string;
  chapterId: string;
};

interface CreateTestModalProps {
  open: boolean;
  isSending: boolean;
  courseOptions: Array<{ value: string; label: string }>;
  onClose: () => void;
  onSubmit: (values: CreateTestSubmitValues) => void;
}

export const CreateTestModal = ({
  open,
  isSending,
  courseOptions,
  onClose,
  onSubmit,
}: CreateTestModalProps) => {
  const [form] = Form.useForm<CreateTestFormValues>();
  const courseId = Form.useWatch('courseId', form);
  const { data: course, isFetching: lessonsLoading } = useGetCourseQuery(courseId ?? '', {
    skip: !courseId,
  });

  const lessonOptions = (course?.chapters ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .flatMap((chapter) =>
      (chapter.lessons ?? [])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((lesson) => ({
          value: lesson.id,
          label: `${chapter.title} → ${lesson.title}`,
        })),
    );

  useEffect(() => {
    if (!courseId) return;
    form.setFieldValue('lessonId', undefined);
  }, [courseId, form]);

  return (
    <Modal
      centered
      title="Створити тест"
      open={open}
      okText="Зберегти"
      cancelText="Скасувати"
      confirmLoading={isSending}
      afterOpenChange={(visible) => {
        if (visible) {
          form.setFieldsValue({
            passingScore: DEFAULT_PASSING_SCORE,
            maxAttempts: DEFAULT_MAX_ATTEMPTS,
          });
        }
      }}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() => {
        void form.validateFields().then((values) => {
          const chapter = (course?.chapters ?? []).find((item) =>
            (item.lessons ?? []).some((lesson) => lesson.id === values.lessonId),
          );
          if (!chapter) return;
          onSubmit({
            name: values.name.trim(),
            description: values.description?.trim() || undefined,
            courseId: values.courseId,
            chapterId: chapter.id,
            lessonId: values.lessonId,
            passingScore: values.passingScore,
            maxAttempts: values.maxAttempts,
            ...(values.timeLimitMinutes ? { timeLimitMinutes: values.timeLimitMinutes } : {}),
          });
        });
      }}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          passingScore: DEFAULT_PASSING_SCORE,
          maxAttempts: DEFAULT_MAX_ATTEMPTS,
        }}
      >
        <Form.Item
          label="Назва"
          name="name"
          rules={[{ required: true, message: 'Вкажіть назву' }, { max: 255 }]}
        >
          <Input placeholder="Тест: попереджувальні знаки" />
        </Form.Item>
        <Form.Item label="Опис" name="description" rules={[{ max: 1000 }]}>
          <Input.TextArea rows={2} />
        </Form.Item>
        <Form.Item
          label="Курс"
          name="courseId"
          rules={[{ required: true, message: 'Оберіть курс' }]}
        >
          <Select showSearch optionFilterProp="label" options={courseOptions} />
        </Form.Item>
        <Form.Item
          label="Теоретичний урок"
          name="lessonId"
          rules={[{ required: true, message: 'Оберіть урок' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder={courseId ? 'Тема → урок' : 'Спочатку оберіть курс'}
            disabled={!courseId}
            loading={lessonsLoading}
            options={lessonOptions}
          />
        </Form.Item>
        <Form.Item
          label="Прохідний бал, %"
          name="passingScore"
          rules={[{ required: true, message: 'Вкажіть прохідний бал' }]}
        >
          <InputNumber min={1} max={100} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          label="Максимум спроб"
          name="maxAttempts"
          rules={[{ required: true, message: 'Вкажіть ліміт спроб' }]}
        >
          <InputNumber min={1} max={10} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Ліміт часу, хв" name="timeLimitMinutes">
          <InputNumber min={1} max={180} style={{ width: '100%' }} placeholder="Без ліміту" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
