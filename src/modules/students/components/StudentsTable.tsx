import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  Dropdown,
  Flex,
  Grid,
  List,
  Pagination,
  Table,
  Tag,
  theme,
  Typography,
} from 'antd';
import type { TableColumnsType, TableProps } from 'antd';
import { DeleteOutlined, EditOutlined, EllipsisOutlined, EyeOutlined } from '@ant-design/icons';
import { useTableSelection } from '@/shared/hooks/useTableSelection';
import type {
  StudentListItem,
  StudentPaymentStatus,
  TrainingStatus,
} from '@/store/api/endpoints/studentsApi';
import {
  PAYMENT_STATUS_COLORS,
  PAYMENT_STATUS_LABELS,
  TRAINING_STATUS_COLORS,
  TRAINING_STATUS_LABELS,
  TRANSMISSION_SHORT_LABELS,
} from '@/modules/students/constants';

const { Text } = Typography;

const formatHours = (value: number) => {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
};

const renderLearningProgress = (student: StudentListItem) => {
  const theory = student.theoryProgress;
  const practice = student.practiceProgress;
  if (!theory && !practice) return '—';

  return (
    <Flex vertical gap={2} style={{ minWidth: 0 }}>
      {theory ? (
        <Text style={{ fontSize: 12 }}>
          теорія → {theory.completedLessonCount} з {theory.totalLessonCount} уроків
        </Text>
      ) : null}
      {practice ? (
        <Text style={{ fontSize: 12 }}>
          практика → {formatHours(practice.completedHours)} з {formatHours(practice.requiredHours)}{' '}
          годин
        </Text>
      ) : null}
    </Flex>
  );
};

const desktopColumns: TableColumnsType<StudentListItem> = [
  {
    title: 'Студенти',
    key: 'student',
    sorter: true,
    sortDirections: ['ascend', 'descend'],
    ellipsis: true,
    render: (_value, student) => (
      <Text strong>
        {student.lastName} {student.firstName}
      </Text>
    ),
  },
  {
    title: 'Група',
    key: 'group',
    ellipsis: true,
    responsive: ['lg'],
    render: (_value, student) => student.group?.name ?? '—',
  },
  {
    title: 'Категорія / КПП',
    key: 'categoryTransmission',
    responsive: ['lg'],
    render: (_value, student) => {
      if (!student.category && !student.transmission) return '—';
      const category = student.category ?? '—';
      const transmission = student.transmission
        ? TRANSMISSION_SHORT_LABELS[student.transmission]
        : '—';
      return `${category} / ${transmission}`;
    },
  },
  {
    title: 'Статус',
    dataIndex: 'trainingStatus',
    key: 'trainingStatus',
    render: (status: TrainingStatus | null | undefined) =>
      status ? (
        <Tag color={TRAINING_STATUS_COLORS[status]}>{TRAINING_STATUS_LABELS[status]}</Tag>
      ) : (
        '—'
      ),
  },
  {
    title: 'Оплата',
    dataIndex: 'paymentStatus',
    key: 'paymentStatus',
    responsive: ['md'],
    render: (status: StudentPaymentStatus | null | undefined) =>
      status ? (
        <Tag color={PAYMENT_STATUS_COLORS[status]}>{PAYMENT_STATUS_LABELS[status]}</Tag>
      ) : (
        '—'
      ),
  },
  {
    title: 'Прогрес',
    key: 'progress',
    ellipsis: true,
    responsive: ['xl'],
    render: (_value, student) => renderLearningProgress(student),
  },
];

interface StudentsTableProps {
  students: StudentListItem[];
  loading: boolean;
  page: number;
  pageSize: number;
  total: number;
  deletingId: string | null;
  cardPathPrefix: string;
  mode?: 'manage' | 'view';
  onChange: TableProps<StudentListItem>['onChange'];
  onEdit: (student: StudentListItem) => void;
  onDelete: (student: StudentListItem) => void;
}

export const StudentsTable = ({
  students,
  loading,
  page,
  pageSize,
  total,
  deletingId,
  cardPathPrefix,
  mode = 'manage',
  onChange,
  onEdit,
  onDelete,
}: StudentsTableProps) => {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { rowSelection } = useTableSelection();
  const { token } = theme.useToken();

  const openActions = (student: StudentListItem) => (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          { key: 'view', icon: <EyeOutlined />, label: 'Переглянути' },
          ...(mode === 'manage'
            ? [
                { key: 'edit', icon: <EditOutlined />, label: 'Редагувати' },
                {
                  key: 'archive',
                  icon: <DeleteOutlined />,
                  label: 'Архівувати',
                  danger: true,
                  disabled: student.status === 'ARCHIVED',
                },
              ]
            : []),
        ],
        onClick: ({ key }) => {
          if (key === 'view') navigate(`${cardPathPrefix}/${student.id}`);
          if (key === 'edit') onEdit(student);
          if (key === 'archive') onDelete(student);
        },
      }}
    >
      <Button
        type="text"
        size="small"
        aria-label={`Дії для ${student.lastName} ${student.firstName}`}
        icon={<EllipsisOutlined />}
        loading={deletingId === student.id}
      />
    </Dropdown>
  );

  if (isMobile) {
    return (
      <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
        <List
          loading={loading}
          split={false}
          dataSource={students}
          locale={{ emptyText: 'Студентів поки немає' }}
          renderItem={(student) => {
            const status = student.trainingStatus;
            const payment = student.paymentStatus;
            return (
              <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`${cardPathPrefix}/${student.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      navigate(`${cardPathPrefix}/${student.id}`);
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
                        {student.lastName} {student.firstName}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                        {student.group?.name ?? 'Без групи'}
                        {student.category
                          ? ` · ${student.category}${
                              student.transmission
                                ? ` / ${TRANSMISSION_SHORT_LABELS[student.transmission]}`
                                : ''
                            }`
                          : ''}
                      </Text>
                      <Flex gap={6} wrap>
                        {status ? (
                          <Tag
                            color={TRAINING_STATUS_COLORS[status]}
                            style={{ marginInlineEnd: 0 }}
                          >
                            {TRAINING_STATUS_LABELS[status]}
                          </Tag>
                        ) : null}
                        {payment ? (
                          <Tag
                            color={PAYMENT_STATUS_COLORS[payment]}
                            style={{ marginInlineEnd: 0 }}
                          >
                            {PAYMENT_STATUS_LABELS[payment]}
                          </Tag>
                        ) : null}
                      </Flex>
                    </Flex>
                    <div onClick={(event) => event.stopPropagation()}>{openActions(student)}</div>
                  </Flex>
                </div>
              </List.Item>
            );
          }}
        />
        {total > pageSize ? (
          <Flex justify="center">
            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              size="small"
              showSizeChanger={false}
              onChange={(nextPage) =>
                onChange?.(
                  { current: nextPage, pageSize },
                  {},
                  {},
                  { currentDataSource: students, action: 'paginate' },
                )
              }
            />
          </Flex>
        ) : null}
      </Flex>
    );
  }

  return (
    <Card
      styles={{ body: { padding: 0 } }}
      style={{
        marginTop: 0,
        background: token.colorBgContainer,
        overflow: 'hidden',
      }}
    >
      <Table<StudentListItem>
        rowKey="id"
        tableLayout="fixed"
        rowSelection={mode === 'manage' ? rowSelection : undefined}
        columns={[
          ...desktopColumns,
          {
            title: 'Дії',
            key: 'actions',
            width: 64,
            render: (_value, student) => <Flex justify="end">{openActions(student)}</Flex>,
          },
        ]}
        dataSource={students}
        loading={loading}
        onChange={onChange}
        locale={{ emptyText: 'Студентів поки немає' }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: false,
        }}
      />
    </Card>
  );
};
