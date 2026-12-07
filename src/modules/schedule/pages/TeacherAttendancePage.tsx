import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Card,
  Flex,
  Grid,
  List,
  Pagination,
  Radio,
  Select,
  Skeleton,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { LESSON_STATUS_LABELS } from '@/modules/practice/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useGetMyLessonsQuery,
  useGetTheoryAttendanceQuery,
  useUpdateTheoryAttendanceMutation,
  type AttendanceStatus,
  type LessonAttendanceStudent,
  type TheoryLesson,
} from '@/store/api/endpoints/lessonsApi';

const { Title, Text } = Typography;

type JournalMark = Extract<AttendanceStatus, 'PRESENT' | 'ABSENT'>;

const ATTENDANCE_OPTIONS: Array<{ label: string; value: JournalMark }> = [
  { label: 'Присутній', value: 'PRESENT' },
  { label: 'Відсутній', value: 'ABSENT' },
];

const STATUS_COLOR: Record<JournalMark, string> = {
  PRESENT: 'green',
  ABSENT: 'red',
};

const STATUS_LABEL: Record<JournalMark, string> = {
  PRESENT: 'Присутній',
  ABSENT: 'Відсутній',
};

const toJournalMark = (status?: AttendanceStatus | null): JournalMark | undefined =>
  status === 'PRESENT' || status === 'ABSENT' ? status : undefined;

const attendanceRange = () => {
  const now = new Date();
  const from = new Date(now);
  from.setDate(from.getDate() - 45);
  const to = new Date(now);
  to.setDate(to.getDate() + 14);
  return { from: from.toISOString(), to: to.toISOString() };
};

export const TeacherAttendancePage = () => {
  const { lessonId: routeLessonId } = useParams<{ lessonId?: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [attendancePage, setAttendancePage] = useState(1);
  const range = useMemo(() => attendanceRange(), []);
  const [marks, setMarks] = useState<Record<string, JournalMark | undefined>>({});

  const lessonsQuery = useGetMyLessonsQuery({
    ...range,
    type: 'THEORY',
    includeCancelled: false,
  });
  const timeZone = lessonsQuery.data?.timezone ?? 'Europe/Kyiv';
  const lessons = useMemo(
    () =>
      (lessonsQuery.data?.items ?? [])
        .filter((item): item is TheoryLesson => item.type === 'THEORY')
        .slice()
        .sort(
          (left, right) =>
            new Date(right.scheduledAt).getTime() - new Date(left.scheduledAt).getTime(),
        ),
    [lessonsQuery.data],
  );

  const lessonId = routeLessonId || lessons[0]?.id;
  const attendanceQuery = useGetTheoryAttendanceQuery(lessonId ?? '', {
    skip: !lessonId,
  });
  const journalLessons = useMemo(() => {
    const fromAttendance = attendanceQuery.data?.lesson;
    if (!fromAttendance || lessons.some((lesson) => lesson.id === fromAttendance.id)) {
      return lessons;
    }
    return [fromAttendance, ...lessons];
  }, [attendanceQuery.data?.lesson, lessons]);
  const selectedLesson = journalLessons.find((lesson) => lesson.id === lessonId) ?? null;

  useEffect(() => {
    if (!routeLessonId && lessons[0]) {
      navigate(`/teacher/attendance/${lessons[0].id}`, { replace: true });
    }
  }, [routeLessonId, lessons, navigate]);
  const [updateAttendance, { isLoading: isSaving }] = useUpdateTheoryAttendanceMutation();

  const students = attendanceQuery.data?.students ?? [];
  const activeStudents = students.filter((student) => student.enrollmentStatus === 'ACTIVE');
  const editable = Boolean(attendanceQuery.data?.editable);

  useEffect(() => {
    if (!attendanceQuery.data) return;
    setMarks(
      Object.fromEntries(
        attendanceQuery.data.students.map((student) => [
          student.id,
          toJournalMark(student.attendance?.status),
        ]),
      ),
    );
  }, [attendanceQuery.data]);

  const missing = activeStudents.filter(
    (student) => marks[student.id] !== 'PRESENT' && marks[student.id] !== 'ABSENT',
  );

  const onSelectLesson = (id: string) => {
    setAttendancePage(1);
    navigate(`/teacher/attendance/${id}`);
  };

  const groupName =
    selectedLesson?.group.name ?? attendanceQuery.data?.lesson.group.name ?? '—';

  const renderMark = (row: LessonAttendanceStudent) => {
    const current = marks[row.id];
    const canEdit = editable && row.enrollmentStatus === 'ACTIVE';
    if (!canEdit) {
      return current ? (
        <Tag color={STATUS_COLOR[current]}>{STATUS_LABEL[current]}</Tag>
      ) : (
        <Text type="secondary">—</Text>
      );
    }
    return (
      <Radio.Group
        optionType="button"
        buttonStyle="solid"
        size="small"
        value={current}
        options={ATTENDANCE_OPTIONS}
        onChange={(event) =>
          setMarks((prev) => ({
            ...prev,
            [row.id]: event.target.value as JournalMark,
          }))
        }
      />
    );
  };

  const pageStudents = students.slice(
    (attendancePage - 1) * DEFAULT_TABLE_PAGE_SIZE,
    attendancePage * DEFAULT_TABLE_PAGE_SIZE,
  );

  const desktopColumns: TableColumnsType<LessonAttendanceStudent> = [
    {
      title: 'Студент',
      key: 'name',
      ellipsis: true,
      render: (_, row) => (
        <Text>
          {row.lastName} {row.firstName}
        </Text>
      ),
    },
    {
      title: 'Група',
      key: 'group',
      width: 160,
      responsive: ['lg'],
      render: () => groupName,
    },
    {
      title: 'Статус у групі',
      dataIndex: 'enrollmentStatus',
      width: 140,
      responsive: ['md'],
      render: (value: LessonAttendanceStudent['enrollmentStatus']) =>
        value === 'ACTIVE' ? <Tag color="blue">Активний</Tag> : <Tag>{value ?? '—'}</Tag>,
    },
    {
      title: 'Відмітка',
      key: 'mark',
      width: 280,
      render: (_, row) => renderMark(row),
    },
  ];

  const onSave = async () => {
    if (!lessonId) return;
    if (missing.length > 0) {
      message.warning('Оберіть «Присутній» або «Відсутній» для кожного активного студента');
      return;
    }
    try {
      await updateAttendance({
        id: lessonId,
        body: {
          records: activeStudents.map((student) => ({
            studentId: student.id,
            status: marks[student.id] as JournalMark,
          })),
        },
      }).unwrap();
      message.success('Відвідуваність збережено');
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, 'Не вдалося зберегти відвідуваність'));
    }
  };

  if (lessonsQuery.isLoading && !lessonsQuery.data) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (lessonsQuery.isError) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити заняття"
        action={
          <Button type="link" size="small" onClick={() => void lessonsQuery.refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  return (
    <Flex vertical gap={16}>
      <Breadcrumb
        items={[
          { title: <Link to="/teacher/schedule">Мій розклад</Link> },
          { title: 'Журнал відвідуваності' },
        ]}
      />

      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Журнал відвідуваності
          </Title>
          <Text type="secondary">
            Оберіть теоретичне заняття і відмітьте студентів у таблиці.
          </Text>
        </Flex>
        <Button
          type="primary"
          loading={isSaving}
          disabled={!lessonId || !editable || missing.length > 0 || activeStudents.length === 0}
          onClick={() => void onSave()}
        >
          Зберегти
        </Button>
      </Flex>

      <Card>
        <Flex vertical gap={12}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Оберіть заняття"
            style={{ maxWidth: 560, width: '100%' }}
            value={lessonId}
            loading={lessonsQuery.isFetching}
            options={journalLessons.map((lesson) => ({
              value: lesson.id,
              label: `${formatLessonTime(lesson.scheduledAt, timeZone)} · ${lesson.group.name} · ${lesson.topic}`,
            }))}
            onChange={onSelectLesson}
          />
          {selectedLesson ? (
            <Flex gap={8} wrap>
              <Tag>{selectedLesson.group.name}</Tag>
              <Tag>{LESSON_STATUS_LABELS[selectedLesson.status]}</Tag>
              <Text type="secondary">{selectedLesson.topic}</Text>
            </Flex>
          ) : null}
        </Flex>
      </Card>

      {!lessonId ? (
        <Alert type="info" showIcon title="Немає теоретичних занять для журналу" />
      ) : attendanceQuery.isLoading ? (
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      ) : attendanceQuery.isError ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити журнал"
          action={
            <Button type="link" size="small" onClick={() => void attendanceQuery.refetch()}>
              Спробувати ще
            </Button>
          }
        />
      ) : (
        <Card>
          {!editable ? (
            <Alert
              type="info"
              showIcon
              title="Це заняття вже не можна редагувати"
              style={{ marginBottom: 16 }}
            />
          ) : null}
          {missing.length > 0 && editable ? (
            <Alert
              type="warning"
              showIcon
              title={`Не відмічено: ${missing.length}`}
              style={{ marginBottom: 16 }}
            />
          ) : null}
          {isMobile ? (
            <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
              <List
                split={false}
                dataSource={pageStudents}
                locale={{ emptyText: 'У групі немає студентів' }}
                renderItem={(row) => (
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
                      <Flex vertical gap={8} style={{ minWidth: 0 }}>
                        <Flex justify="space-between" gap={8} align="flex-start" wrap>
                          <Text strong style={{ wordBreak: 'break-word' }}>
                            {row.lastName} {row.firstName}
                          </Text>
                          {row.enrollmentStatus === 'ACTIVE' ? (
                            <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                              Активний
                            </Tag>
                          ) : (
                            <Tag style={{ marginInlineEnd: 0 }}>{row.enrollmentStatus ?? '—'}</Tag>
                          )}
                        </Flex>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {groupName}
                        </Text>
                        {renderMark(row)}
                      </Flex>
                    </div>
                  </List.Item>
                )}
              />
              {students.length > DEFAULT_TABLE_PAGE_SIZE ? (
                <Flex justify="center">
                  <Pagination
                    current={attendancePage}
                    pageSize={DEFAULT_TABLE_PAGE_SIZE}
                    total={students.length}
                    size="small"
                    showSizeChanger={false}
                    onChange={setAttendancePage}
                  />
                </Flex>
              ) : null}
            </Flex>
          ) : (
            <Table<LessonAttendanceStudent>
              rowKey="id"
              tableLayout="fixed"
              rowSelection={rowSelection}
              pagination={{
                pageSize: DEFAULT_TABLE_PAGE_SIZE,
                showSizeChanger: false,
              }}
              dataSource={students}
              locale={{ emptyText: 'У групі немає студентів' }}
              columns={desktopColumns}
            />
          )}
        </Card>
      )}
    </Flex>
  );
};
