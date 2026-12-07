import { Button, Dropdown, Flex, Grid, List, Table, Tag, Typography, theme } from 'antd';
import type { TableProps } from 'antd';
import { EllipsisOutlined } from '@ant-design/icons';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import {
  BOOKING_STATUS_COLORS,
  BOOKING_STATUS_LABELS,
  LESSON_STATUS_COLORS,
  LESSON_STATUS_LABELS,
} from '@/modules/practice/constants';
import { formatDuration, isOpenPracticeSlot, personName } from '@/modules/practice/utils/practiceRules';
import type { PracticeLesson } from '@/store/api/endpoints/lessonsApi';

const { Text } = Typography;

interface PracticeAdminTableProps {
  lessons: PracticeLesson[];
  timezone: string;
  mode: 'manage' | 'history';
  emptyText: string;
  onDetails: (lesson: PracticeLesson) => void;
  onEdit?: (lesson: PracticeLesson) => void;
  onReschedule?: (lesson: PracticeLesson) => void;
  onCancel?: (lesson: PracticeLesson) => void;
  onDelete?: (lesson: PracticeLesson) => void;
  onConfirm?: (lesson: PracticeLesson) => void;
  onReject?: (lesson: PracticeLesson) => void;
}

export const PracticeAdminTable = ({
  lessons,
  timezone,
  mode,
  emptyText,
  onDetails,
  onEdit,
  onReschedule,
  onCancel,
  onDelete,
  onConfirm,
  onReject,
}: PracticeAdminTableProps) => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();

  const openActions = (lesson: PracticeLesson) => {
    const pending = lesson.bookingStatus === 'PENDING' && Boolean(lesson.student);
    const canDelete = isOpenPracticeSlot(lesson) || lesson.status === 'CANCELLED';
    const label = personName(lesson.student) || lesson.id;

    return (
      <Dropdown
        trigger={['click']}
        menu={{
          items: [
            { key: 'details', label: 'Деталі' },
            ...(mode === 'manage'
              ? [
                  { key: 'edit', label: 'Редагувати' },
                  { key: 'move', label: 'Перенести' },
                  ...(pending
                    ? [
                        { key: 'confirm', label: 'Підтвердити' },
                        { key: 'reject', label: 'Відхилити', danger: true },
                      ]
                    : []),
                  { key: 'cancel', label: 'Скасувати', danger: true },
                ]
              : []),
            ...(canDelete && onDelete
              ? [{ key: 'delete', label: 'Видалити', danger: true }]
              : []),
          ],
          onClick: ({ key }) => {
            if (key === 'details') onDetails(lesson);
            if (key === 'edit') onEdit?.(lesson);
            if (key === 'move') onReschedule?.(lesson);
            if (key === 'cancel') onCancel?.(lesson);
            if (key === 'delete') onDelete?.(lesson);
            if (key === 'confirm') onConfirm?.(lesson);
            if (key === 'reject') onReject?.(lesson);
          },
        }}
      >
        <Button type="text" size="small" icon={<EllipsisOutlined />} aria-label={`Дії для ${label}`} />
      </Dropdown>
    );
  };

  if (isMobile) {
    return (
      <List
        split={false}
        dataSource={lessons}
        locale={{ emptyText }}
        renderItem={(lesson) => (
          <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
            <div
              style={{
                width: '100%',
                minWidth: 0,
                padding: '12px 14px',
                borderRadius: 12,
                border: `1px solid ${token.colorBorderSecondary}`,
                background: token.colorBgContainer,
                boxSizing: 'border-box',
              }}
            >
              <Flex justify="space-between" gap={8} align="flex-start">
                <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
                  <Text strong style={{ wordBreak: 'break-word' }}>
                    {personName(lesson.student) || 'Вільний слот'}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {formatLessonTime(lesson.scheduledAt, timezone)} ·{' '}
                    {formatDuration(lesson.durationMin)}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                    {personName(lesson.instructor)}
                    {lesson.car?.plateNumber ? ` · ${lesson.car.plateNumber}` : ''}
                  </Text>
                  <Flex gap={4} wrap>
                    <Tag
                      color={LESSON_STATUS_COLORS[lesson.status]}
                      style={{ marginInlineEnd: 0 }}
                    >
                      {LESSON_STATUS_LABELS[lesson.status]}
                    </Tag>
                    {lesson.bookingStatus ? (
                      <Tag
                        color={BOOKING_STATUS_COLORS[lesson.bookingStatus] ?? 'default'}
                        style={{ marginInlineEnd: 0 }}
                      >
                        {BOOKING_STATUS_LABELS[lesson.bookingStatus] ?? lesson.bookingStatus}
                      </Tag>
                    ) : null}
                  </Flex>
                </Flex>
                {openActions(lesson)}
              </Flex>
            </div>
          </List.Item>
        )}
      />
    );
  }

  const columns: TableProps<PracticeLesson>['columns'] = [
    {
      title: 'Дата і час',
      key: 'time',
      render: (_, lesson) => formatLessonTime(lesson.scheduledAt, timezone),
    },
    {
      title: 'Студент',
      key: 'student',
      ellipsis: true,
      render: (_, lesson) => personName(lesson.student),
    },
    {
      title: 'Інструктор',
      key: 'instructor',
      ellipsis: true,
      responsive: ['md'],
      render: (_, lesson) => personName(lesson.instructor),
    },
    {
      title: 'Авто',
      key: 'car',
      responsive: ['lg'],
      render: (_, lesson) => lesson.car?.plateNumber ?? '—',
    },
    {
      title: 'Тривалість',
      key: 'duration',
      responsive: ['sm'],
      render: (_, lesson) => formatDuration(lesson.durationMin),
    },
    {
      title: 'Статус',
      key: 'status',
      render: (_, lesson) => (
        <Flex gap={4} wrap>
          <Tag color={LESSON_STATUS_COLORS[lesson.status]}>{LESSON_STATUS_LABELS[lesson.status]}</Tag>
          {lesson.bookingStatus ? (
            <Tag color={BOOKING_STATUS_COLORS[lesson.bookingStatus] ?? 'default'}>
              {BOOKING_STATUS_LABELS[lesson.bookingStatus] ?? lesson.bookingStatus}
            </Tag>
          ) : null}
        </Flex>
      ),
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 64,
      render: (_, lesson) => <Flex justify="end">{openActions(lesson)}</Flex>,
    },
  ];

  return (
    <Table
      rowKey="id"
      tableLayout="fixed"
      columns={columns}
      dataSource={lessons}
      locale={{ emptyText }}
      pagination={{ pageSize: 10, showSizeChanger: false }}
    />
  );
};
