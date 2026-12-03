import { Button, Form, Modal, Select, Space } from 'antd';
import { useGetCoursesQuery } from '@/store/api/endpoints/coursesApi';

interface AssignCourseModalProps {
  open: boolean;
  isSending: boolean;
  currentCourseId?: string | null;
  onClose: () => void;
  onSubmit: (courseId: string | null) => void;
}

export const AssignCourseModal = ({
  open,
  isSending,
  currentCourseId,
  onClose,
  onSubmit,
}: AssignCourseModalProps) => {
  const [form] = Form.useForm<{ courseId?: string }>();
  const { data, isLoading } = useGetCoursesQuery(undefined, { skip: !open });

  const options = (data?.courses ?? [])
    .filter((course) => course.status === 'ACTIVE')
    .map((course) => ({
      value: course.id,
      label: `${course.name} (${course.publicationStatus === 'PUBLISHED' ? 'опубліковано' : 'чернетка — студент не побачить'})`,
    }));

  return (
    <Modal
      centered
      title="Призначити теоретичний курс"
      open={open}
      confirmLoading={isSending}
      onCancel={onClose}
      footer={
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <Button
            danger
            disabled={!currentCourseId || isSending}
            onClick={() => onSubmit(null)}
          >
            Зняти курс
          </Button>
          <Space>
            <Button onClick={onClose}>Скасувати</Button>
            <Button
              type="primary"
              loading={isSending}
              onClick={() =>
                void form.validateFields().then((values) => onSubmit(values.courseId ?? null))
              }
            >
              Зберегти
            </Button>
          </Space>
        </Space>
      }
      destroyOnHidden
    >
      {open ? (
        <Form
          form={form}
          layout="vertical"
          initialValues={{ courseId: currentCourseId ?? undefined }}
        >
          <Form.Item
            label="Курс"
            name="courseId"
            extra="Студент бачить теорію лише якщо курс ACTIVE і опублікований. Архівований курс не підійде. Щоб прибрати курс — «Зняти курс»."
          >
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              loading={isLoading}
              placeholder="Оберіть курс"
              options={options}
            />
          </Form.Item>
        </Form>
      ) : null}
    </Modal>
  );
};
