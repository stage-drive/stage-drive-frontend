import { useNavigate } from 'react-router-dom';
import { Button, Card, Dropdown, Flex, Table, Tag, theme, Typography } from 'antd';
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
    <Flex vertical gap={2} style={{ minWidth: 160 }}>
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

const columns: TableColumnsType<StudentListItem> = [
  {
    title: 'Студенти',
    key: 'student',
    sorter: true,
    sortDirections: ['ascend', 'descend'],
    render: (_value, student) => (
      <Text strong>
        {student.lastName} {student.firstName}
      </Text>
    ),
  },
  {
    title: 'Група',
    key: 'group',
    render: (_value, student) => student.group?.name ?? '—',
  },
  {
    title: 'Категорія / КПП',
    key: 'categoryTransmission',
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
    width: 220,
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
  const { rowSelection } = useTableSelection();
  const { token } = theme.useToken();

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
        rowSelection={rowSelection}
        columns={[
          ...columns,
          {
            title: 'Дії',
            key: 'actions',
            width: 80,
            render: (_value, student) => (
              <Flex justify="end">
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
                    aria-label={`Дії для ${student.lastName} ${student.firstName}`}
                    icon={<EllipsisOutlined />}
                    loading={deletingId === student.id}
                  />
                </Dropdown>
              </Flex>
            ),
          },
        ]}
        dataSource={students}
        loading={loading}
        onChange={onChange}
        locale={{ emptyText: 'Студентів поки немає' }}
        scroll={{ x: 1100 }}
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
