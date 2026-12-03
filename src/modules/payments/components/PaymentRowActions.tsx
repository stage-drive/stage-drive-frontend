import { Button, Dropdown, Flex } from 'antd';
import {
  CheckOutlined,
  EditOutlined,
  EllipsisOutlined,
  EyeOutlined,
} from '@ant-design/icons';

interface PaymentRowActionsProps {
  label: string;
  canManage?: boolean;
  canMarkPaid?: boolean;
  onView: () => void;
  onEdit?: () => void;
  onMarkPaid?: () => void;
}

export const PaymentRowActions = ({
  label,
  canManage = false,
  canMarkPaid = false,
  onView,
  onEdit,
  onMarkPaid,
}: PaymentRowActionsProps) => (
  <Flex justify="end">
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          { key: 'view', icon: <EyeOutlined />, label: 'Переглянути' },
          ...(canManage
            ? [{ key: 'edit', icon: <EditOutlined />, label: 'Редагувати' }]
            : []),
          ...(canManage && canMarkPaid
            ? [{ key: 'markPaid', icon: <CheckOutlined />, label: 'Позначити оплаченим' }]
            : []),
        ],
        onClick: ({ key }) => {
          if (key === 'view') onView();
          if (key === 'edit') onEdit?.();
          if (key === 'markPaid') onMarkPaid?.();
        },
      }}
    >
      <Button type="text" icon={<EllipsisOutlined />} aria-label={`Дії для ${label}`} />
    </Dropdown>
  </Flex>
);
