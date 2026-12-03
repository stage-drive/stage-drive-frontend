import { Form, Modal, Select } from 'antd';
import { GROUP_STATUS_LABELS } from '@/modules/groups/constants';
import type { TrainingGroupStatus } from '@/store/api/endpoints/groupsApi';

interface GroupStatusModalProps {
  open: boolean;
  isSending: boolean;
  options: TrainingGroupStatus[];
  onClose: () => void;
  onSubmit: (status: TrainingGroupStatus) => void;
}

export const GroupStatusModal = ({
  open,
  isSending,
  options,
  onClose,
  onSubmit,
}: GroupStatusModalProps) => {
  const [form] = Form.useForm<{ status: TrainingGroupStatus }>();

  return (
    <Modal
      centered
      title="Змінити статус групи"
      open={open}
      okText="Зберегти"
      cancelText="Скасувати"
      confirmLoading={isSending}
      onCancel={onClose}
      onOk={() => void form.validateFields().then((values) => onSubmit(values.status))}
      destroyOnHidden
    >
      {open ? (
        <Form form={form} layout="vertical">
          <Form.Item
            label="Статус"
            name="status"
            rules={[{ required: true, message: 'Оберіть статус' }]}
          >
            <Select
              placeholder="Оберіть статус"
              options={options.map((status) => ({
                value: status,
                label: GROUP_STATUS_LABELS[status],
              }))}
            />
          </Form.Item>
        </Form>
      ) : null}
    </Modal>
  );
};
