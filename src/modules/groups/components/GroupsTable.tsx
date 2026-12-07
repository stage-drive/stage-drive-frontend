import { useNavigate } from 'react-router-dom';
import {
  Button,
  Dropdown,
  Flex,
  Grid,
  List,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { TableProps } from 'antd';
import { EditOutlined, EllipsisOutlined, EyeOutlined, SwapOutlined } from '@ant-design/icons';
import { GROUP_STATUS_COLORS, GROUP_STATUS_LABELS } from '@/modules/groups/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import type { TrainingGroupListItem } from '@/store/api/endpoints/groupsApi';

const { Text } = Typography;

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
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();

  const openActions = (record: TrainingGroupListItem) => (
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
      <Button
        type="text"
        size="small"
        icon={<EllipsisOutlined />}
        aria-label={`Дії для ${record.name}`}
      />
    </Dropdown>
  );

  if (isMobile) {
    return (
      <List
        loading={loading}
        split={false}
        dataSource={groups}
        locale={{ emptyText: 'Груп поки немає' }}
        renderItem={(record) => (
          <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => navigate(`${cardPathPrefix}/${record.id}`)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  navigate(`${cardPathPrefix}/${record.id}`);
                }
              }}
              style={{
                width: '100%',
                minWidth: 0,
                padding: '12px 14px',
                borderRadius: 12,
                border: `1px solid ${token.colorBorderSecondary}`,
                background: token.colorBgContainer,
                boxSizing: 'border-box',
                cursor: 'pointer',
              }}
            >
              <Flex justify="space-between" gap={8} align="flex-start">
                <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
                  <Text strong style={{ wordBreak: 'break-word' }}>
                    {record.name}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                    {record.teacher.lastName} {record.teacher.firstName}
                    {record.course?.name ? ` · ${record.course.name}` : ''}
                  </Text>
                  <Flex gap={6} wrap align="center">
                    <Tag
                      color={GROUP_STATUS_COLORS[record.status]}
                      style={{ marginInlineEnd: 0 }}
                    >
                      {GROUP_STATUS_LABELS[record.status]}
                    </Tag>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {record.studentsCount} студ.
                    </Text>
                  </Flex>
                </Flex>
                <div onClick={(event) => event.stopPropagation()}>{openActions(record)}</div>
              </Flex>
            </div>
          </List.Item>
        )}
      />
    );
  }

  const columns: TableProps<TrainingGroupListItem>['columns'] = [
    {
      title: 'Назва',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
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
      ellipsis: true,
      responsive: ['md'],
      render: (_, record) => `${record.teacher.lastName} ${record.teacher.firstName}`,
    },
    {
      title: 'Курс',
      key: 'course',
      ellipsis: true,
      responsive: ['lg'],
      render: (_, record) => record.course?.name ?? '—',
    },
    {
      title: 'Студентів',
      dataIndex: 'studentsCount',
      key: 'studentsCount',
      width: 110,
      responsive: ['sm'],
    },
    {
      title: 'Період',
      key: 'period',
      responsive: ['lg'],
      render: (_, record) => {
        const start = record.startDate ? new Date(record.startDate).toLocaleDateString('uk-UA') : '—';
        const end = record.endDate ? new Date(record.endDate).toLocaleDateString('uk-UA') : '—';
        return `${start} – ${end}`;
      },
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 64,
      render: (_, record) => <Flex justify="end">{openActions(record)}</Flex>,
    },
  ];

  return (
    <Table
      rowKey="id"
      tableLayout="fixed"
      rowSelection={mode === 'manage' ? rowSelection : undefined}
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
