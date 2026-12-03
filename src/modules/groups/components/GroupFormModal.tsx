import { DatePicker, Form, Input, Modal, Select } from 'antd';
import type { Dayjs } from 'dayjs';

export interface GroupFormValues {
  name: string;
  teacherId: string;
  startDate?: Dayjs | null;
  endDate?: Dayjs | null;
}

interface GroupFormModalProps {
  open: boolean;
  title: string;
  okText: string;
  isSending: boolean;
  form: ReturnType<typeof Form.useForm<GroupFormValues>>[0];
  teacherOptions: Array<{ value: string; label: string }>;
  teachersLoading?: boolean;
  initialValues?: Partial<GroupFormValues>;
  onClose: () => void;
  onSubmit: (values: GroupFormValues) => void;
}

export const GroupFormModal = ({
  open,
  title,
  okText,
  isSending,
  form,
  teacherOptions,
  teachersLoading,
  initialValues,
  onClose,
  onSubmit,
}: GroupFormModalProps) => (
  <Modal
    centered
    title={title}
    open={open}
    okText={okText}
    cancelText="Скасувати"
    confirmLoading={isSending}
    onCancel={onClose}
    onOk={() => void form.validateFields().then(onSubmit)}
    destroyOnHidden
  >
    {open ? (
      <Form form={form} layout="vertical" initialValues={initialValues}>
        <Form.Item
          label="Назва групи"
          name="name"
          rules={[
            { required: true, message: 'Введіть назву групи' },
            { max: 120, message: 'Максимум 120 символів' },
          ]}
        >
          <Input placeholder="ПДР — Група А" />
        </Form.Item>
        <Form.Item
          label="Викладач"
          name="teacherId"
          rules={[{ required: true, message: 'Оберіть викладача' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            loading={teachersLoading}
            placeholder="Оберіть викладача"
            options={teacherOptions}
          />
        </Form.Item>
        <Form.Item label="Дата початку" name="startDate">
          <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
        </Form.Item>
        <Form.Item
          label="Дата завершення"
          name="endDate"
          dependencies={['startDate']}
          rules={[
            ({ getFieldValue }) => ({
              validator(_, value) {
                const start = getFieldValue('startDate') as Dayjs | null | undefined;
                if (!value || !start || !value.isBefore(start, 'day')) return Promise.resolve();
                return Promise.reject(new Error('Дата завершення не може бути раніше початку'));
              },
            }),
          ]}
        >
          <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
        </Form.Item>
      </Form>
    ) : null}
  </Modal>
);
