import { useNavigate } from 'react-router-dom';
import { Button, Dropdown, Flex, Table, Tag } from 'antd';
import type { TableProps } from 'antd';
import { EditOutlined, EllipsisOutlined, EyeOutlined, SwapOutlined } from '@ant-design/icons';
import { GROUP_STATUS_COLORS, GROUP_STATUS_LABELS } from '@/modules/groups/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import type { TrainingGroupListItem } from '@/store/api/endpoints/groupsApi';

interface GroupsTableProps {
  groups: TrainingGroupListItem[];
  loading: boolean;
  mode: 'manage' | 'view';
  cardPathPrefix: string;
  onChangeStatus?: (group: TrainingGroupListItem) => void;
}

export const GroupsTable = ({
  groups,
  loading,
  mode,
  cardPathPrefix,
  onChangeStatus,
}: GroupsTableProps) => {
  const navigate = useNavigate();
  const { rowSelection } = useTableSelection();

  const columns: TableProps<TrainingGroupListItem>['columns'] = [
    {
      title: 'Назва',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      key: 'status',
      render: (status: TrainingGroupListItem['status']) => (
        <Tag color={GROUP_STATUS_COLORS[status]}>{GROUP_STATUS_LABELS[status]}</Tag>
      ),
    },
    {
      title: 'Викладач',
      key: 'teacher',
      render: (_, record) => `${record.teacher.lastName} ${record.teacher.firstName}`,
    },
    {
      title: 'Курс',
      key: 'course',
      render: (_, record) => record.course?.name ?? '—',
    },
    {
      title: 'Студентів',
      dataIndex: 'studentsCount',
      key: 'studentsCount',
      width: 110,
    },
    {
      title: 'Період',
      key: 'period',
      render: (_, record) => {
        const start = record.startDate ? new Date(record.startDate).toLocaleDateString('uk-UA') : '—';
        const end = record.endDate ? new Date(record.endDate).toLocaleDateString('uk-UA') : '—';
        return `${start} – ${end}`;
      },
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 80,
      render: (_, record) => (
        <Flex justify="end">
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: 'open',
                  icon: mode === 'manage' ? <EditOutlined /> : <EyeOutlined />,
                  label: mode === 'manage' ? 'Редагувати' : 'Переглянути',
                },
                ...(mode === 'manage'
                  ? [
                      {
                        key: 'status',
                        icon: <SwapOutlined />,
                        label: 'Змінити статус',
                        disabled: !onChangeStatus,
                      },
                    ]
                  : []),
              ],
              onClick: ({ key }) => {
                if (key === 'open') navigate(`${cardPathPrefix}/${record.id}`);
                if (key === 'status') onChangeStatus?.(record);
              },
            }}
          >
            <Button type="text" icon={<EllipsisOutlined />} aria-label={`Дії для ${record.name}`} />
          </Dropdown>
        </Flex>
      ),
    },
  ];

  return (
    <Table
      rowKey="id"
      rowSelection={rowSelection}
      loading={loading}
      columns={columns}
      dataSource={groups}
      pagination={{
        pageSize: DEFAULT_TABLE_PAGE_SIZE,
        showSizeChanger: false,
      }}
    />
  );
};
