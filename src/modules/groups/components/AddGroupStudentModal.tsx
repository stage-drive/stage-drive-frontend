import { Form, Modal, Select } from 'antd';
import { useGetStudentsQuery } from '@/store/api/endpoints/studentsApi';

interface AddGroupStudentModalProps {
  open: boolean;
  isSending: boolean;
  onClose: () => void;
  onSubmit: (studentId: string) => void;
}

export const AddGroupStudentModal = ({
  open,
  isSending,
  onClose,
  onSubmit,
}: AddGroupStudentModalProps) => {
  const [form] = Form.useForm<{ studentId: string }>();
  const { data, isLoading } = useGetStudentsQuery(
    { status: 'ACTIVE', limit: 100, sortBy: 'lastName', sortOrder: 'asc' },
    { skip: !open },
  );

  const options = (data?.students ?? []).map((student) => ({
    value: student.id,
    label: `${student.lastName} ${student.firstName} (${student.email})`,
  }));

  return (
    <Modal
      centered
      title="Додати студента до групи"
      open={open}
      okText="Додати"
      cancelText="Скасувати"
      confirmLoading={isSending}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() => void form.validateFields().then((values) => onSubmit(values.studentId))}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="Студент"
          name="studentId"
          rules={[{ required: true, message: 'Оберіть студента' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            loading={isLoading}
            placeholder="Оберіть студента"
            options={options}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
