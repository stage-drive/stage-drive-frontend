import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Card,
  Dropdown,
  Flex,
  Grid,
  List,
  Radio,
  Segmented,
  Select,
  Skeleton,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import {
  CalendarOutlined,
  EllipsisOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import {
  LESSON_STATUS_COLORS,
  LESSON_STATUS_LABELS,
} from '@/modules/practice/constants';
import { PracticeDetailsModal } from '@/modules/practice/components/PracticeDetailsModal';
import { personName } from '@/modules/practice/utils/practiceRules';
import { CancelLessonModal } from '@/modules/schedule/components/CancelLessonModal';
import { CreateTheoryLessonModal } from '@/modules/schedule/components/CreateTheoryLessonModal';
import { EditTheoryLessonModal } from '@/modules/schedule/components/EditTheoryLessonModal';
import { RescheduleLessonModal } from '@/modules/schedule/components/RescheduleLessonModal';
import { ScheduleCalendar, type ScheduleEntry } from '@/modules/schedule/components/ScheduleCalendar';
import { readLessonActionError, type LessonActionError } from '@/modules/schedule/utils/lessonErrors';
import {
  boundsForView,
  formatViewTitle,
  shiftCursor,
  todayKey,
  type ScheduleViewMode,
} from '@/modules/schedule/utils/calendarRange';
import { toSchoolDateTimeIso, wallClockInTimeZone } from '@/modules/schedule/utils/lessonTime';
import {
  THEORY_FORMAT_COLORS,
  THEORY_FORMAT_LABELS,
  theoryLessonFormat,
} from '@/modules/schedule/utils/theoryFormat';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetCourseQuery } from '@/store/api/endpoints/coursesApi';
import {
  useCancelPracticeLessonMutation,
  useCancelTheoryLessonMutation,
  useCreateTheoryLessonMutation,
  useDeleteTheoryLessonMutation,
  useGetPracticeLessonsQuery,
  useGetTheoryAttendanceQuery,
  useGetTheoryLessonsQuery,
  useReschedulePracticeLessonMutation,
  useRescheduleTheoryLessonMutation,
  useUpdateTheoryLessonMutation,
  type LessonStatus,
  type PracticeLesson,
  type TheoryLesson,
} from '@/store/api/endpoints/lessonsApi';
import { useGetGroupsQuery } from '@/store/api/endpoints/groupsApi';
import { useGetOrganizationMembersQuery } from '@/store/api/endpoints/usersApi';

const { Text, Title } = Typography;

type ScheduleKind = 'THEORY' | 'PRACTICE';
type ScheduleLayout = 'calendar' | 'table';

const STATUS_OPTIONS: Array<{ value: LessonStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Усі статуси' },
  { value: 'SCHEDULED', label: 'Заплановано' },
  { value: 'COMPLETED', label: 'Проведено' },
  { value: 'CANCELLED', label: 'Скасовано' },
  { value: 'NO_SHOW', label: 'Неявка' },
];

export const AdminSchedulePage = () => {
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [kind, setKind] = useState<ScheduleKind>('THEORY');
  const [layout, setLayout] = useState<ScheduleLayout>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      ? 'table'
      : 'calendar',
  );
  const [mode, setMode] = useState<ScheduleViewMode>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      ? 'day'
      : 'week',
  );
  const [cursor, setCursor] = useState(() => todayKey('Europe/Kyiv'));
  const [status, setStatus] = useState<LessonStatus | 'ALL'>('ALL');
  const [instructorId, setInstructorId] = useState<string>();
  const [teacherId, setTeacherId] = useState<string>();
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [selectedPractice, setSelectedPractice] = useState<PracticeLesson | null>(null);
  const [selectedTheory, setSelectedTheory] = useState<TheoryLesson | null>(null);
  const [editingTheory, setEditingTheory] = useState<TheoryLesson | null>(null);
  const [movingPractice, setMovingPractice] = useState<PracticeLesson | null>(null);
  const [movingTheory, setMovingTheory] = useState<TheoryLesson | null>(null);
  const [cancellingPractice, setCancellingPractice] = useState<PracticeLesson | null>(null);
  const [cancellingTheory, setCancellingTheory] = useState<TheoryLesson | null>(null);
  const [actionError, setActionError] = useState<LessonActionError | null>(null);

  const [searchParams] = useSearchParams();
  const focusLessonId = searchParams.get('lesson');
  const focusedAttendance = useGetTheoryAttendanceQuery(focusLessonId ?? '', {
    skip: !focusLessonId,
  });
  const previewZone = 'Europe/Kyiv';
  const bounds = useMemo(() => boundsForView(cursor, mode, previewZone), [cursor, mode]);

  useEffect(() => {
    const lesson = focusedAttendance.data?.lesson;
    if (!focusLessonId || !lesson || lesson.id !== focusLessonId) return;
    setKind('THEORY');
    setCursor(wallClockInTimeZone(lesson.scheduledAt, previewZone).date);
    setSelectedTheory(lesson);
    setSelectedPractice(null);
  }, [focusLessonId, focusedAttendance.data]);

  // Тягнемо обидва списки завжди: інакше після перемикання Теорія/Практика
  // здається, що «розкладу немає», хоча заняття є в іншій вкладці.
  const practiceQuery = useGetPracticeLessonsQuery({ ...bounds, includeCancelled: true });
  const theoryQuery = useGetTheoryLessonsQuery({ ...bounds, includeCancelled: true });

  const timeZone =
    kind === 'PRACTICE'
      ? (practiceQuery.data?.timezone ?? previewZone)
      : (theoryQuery.data?.timezone ?? previewZone);
  const zoneBounds = useMemo(() => boundsForView(cursor, mode, timeZone), [cursor, mode, timeZone]);
  const needsZoneQuery = zoneBounds.from !== bounds.from || zoneBounds.to !== bounds.to;

  const zonedPractice = useGetPracticeLessonsQuery(
    { ...zoneBounds, includeCancelled: true },
    { skip: !needsZoneQuery },
  );
  const zonedTheory = useGetTheoryLessonsQuery(
    { ...zoneBounds, includeCancelled: true },
    { skip: !needsZoneQuery },
  );

  const practiceSource = needsZoneQuery ? zonedPractice.data : practiceQuery.data;
  const theorySource = needsZoneQuery ? zonedTheory.data : theoryQuery.data;

  const practiceLessons = useMemo(
    () => practiceSource?.items ?? practiceQuery.data?.items ?? [],
    [practiceSource, practiceQuery.data],
  );
  const theoryLessons = useMemo(
    () => theorySource?.items ?? theoryQuery.data?.items ?? [],
    [theorySource, theoryQuery.data],
  );

  const [createTheory, { isLoading: isCreatingTheory }] = useCreateTheoryLessonMutation();
  const [updateTheory, { isLoading: isUpdatingTheory }] = useUpdateTheoryLessonMutation();
  const [deleteTheory, { isLoading: isDeletingTheory }] = useDeleteTheoryLessonMutation();
  const [reschedulePractice, { isLoading: isMovingPractice }] =
    useReschedulePracticeLessonMutation();
  const [cancelPractice, { isLoading: isCancellingPractice }] = useCancelPracticeLessonMutation();
  const [rescheduleTheory, { isLoading: isMovingTheory }] = useRescheduleTheoryLessonMutation();
  const [cancelTheory, { isLoading: isCancellingTheory }] = useCancelTheoryLessonMutation();
  const { data: groupsData } = useGetGroupsQuery();
  const movingGroupId = movingTheory?.group.id;
  const movingGroup = groupsData?.groups.find((group) => group.id === movingGroupId);
  const selectedTheoryCourseId = selectedTheory?.courseLesson?.courseId;
  const selectedTheoryCourse = useGetCourseQuery(selectedTheoryCourseId ?? '', {
    skip: !selectedTheoryCourseId,
  });
  const selectedTheoryCourseArchived = selectedTheoryCourse.data?.status === 'ARCHIVED';

  const removeTheory = (lesson: TheoryLesson) => {
    modal.confirm({
      title: 'Видалити теоретичне заняття?',
      content: 'Цю дію не можна скасувати.',
      okText: 'Видалити',
      okButtonProps: { danger: true, loading: isDeletingTheory },
      cancelText: 'Назад',
      onOk: async () => {
        try {
          await deleteTheory(lesson.id).unwrap();
          if (selectedTheory?.id === lesson.id) setSelectedTheory(null);
          message.success('Теоретичне заняття видалено');
        } catch (error: unknown) {
          message.error(getApiErrorMessage(error, 'Не вдалося видалити заняття'));
        }
      },
    });
  };

  const teachersQuery = useGetOrganizationMembersQuery({
    role: 'TEACHER',
    status: 'ACTIVE',
    limit: 100,
  });
  const teachers = useMemo(
    () =>
      (teachersQuery.data?.users ?? []).map((teacher) => ({
        value: teacher.id,
        label: personName(teacher),
      })),
    [teachersQuery.data],
  );

  const instructors = useMemo(() => {
    const people = new Map<string, string>();
    for (const lesson of practiceLessons) {
      people.set(lesson.instructor.id, personName(lesson.instructor));
    }
    return [...people.entries()].map(([value, label]) => ({ value, label }));
  }, [practiceLessons]);

  const visiblePractice = practiceLessons.filter((lesson) => {
    if (status !== 'ALL' && lesson.status !== status) return false;
    if (instructorId && lesson.instructor.id !== instructorId) return false;
    return true;
  });

  const visibleTheory = theoryLessons.filter((lesson) => {
    if (status !== 'ALL' && lesson.status !== status) return false;
    if (teacherId && lesson.teacher.id !== teacherId) return false;
    return true;
  });

  const entries: ScheduleEntry[] =
    kind === 'PRACTICE'
      ? visiblePractice.map((lesson) => ({
          id: lesson.id,
          type: 'PRACTICE' as const,
          status: lesson.status,
          title: personName(lesson.student),
          meta: `${personName(lesson.instructor)}${lesson.car ? ` · ${lesson.car.plateNumber}` : ''}`,
          scheduledAt: lesson.scheduledAt,
          durationMin: lesson.durationMin,
          location: lesson.meetingPlace,
        }))
      : visibleTheory.map((lesson) => ({
          id: lesson.id,
          type: 'THEORY' as const,
          status: lesson.status,
          title: lesson.group.name,
          meta: `${personName(lesson.teacher)} · ${lesson.topic}`,
          scheduledAt: lesson.scheduledAt,
          durationMin: lesson.durationMin,
          location: lesson.classroom,
          format: theoryLessonFormat(lesson),
        }));

  const selectLesson = (id: string) => {
    if (kind === 'PRACTICE') {
      setSelectedPractice(visiblePractice.find((lesson) => lesson.id === id) ?? null);
      setSelectedTheory(null);
      return;
    }
    setSelectedTheory(visibleTheory.find((lesson) => lesson.id === id) ?? null);
    setSelectedPractice(null);
  };

  const selectedTheoryFormat = selectedTheory ? theoryLessonFormat(selectedTheory) : null;

  const sortedTheory = useMemo(
    () =>
      [...visibleTheory].sort((left, right) =>
        left.scheduledAt.localeCompare(right.scheduledAt),
      ),
    [visibleTheory],
  );
  const sortedPractice = useMemo(
    () =>
      [...visiblePractice].sort((left, right) =>
        left.scheduledAt.localeCompare(right.scheduledAt),
      ),
    [visiblePractice],
  );

  const activeQuery = kind === 'PRACTICE' ? practiceQuery : theoryQuery;
  const activeZoned = kind === 'PRACTICE' ? zonedPractice : zonedTheory;
  const activeCount = kind === 'PRACTICE' ? practiceLessons.length : theoryLessons.length;

  const listLoading =
    (activeQuery.isLoading || (needsZoneQuery && activeZoned.isLoading)) && activeCount === 0;

  const listError =
    (activeQuery.isError || (needsZoneQuery && activeZoned.isError)) && activeCount === 0;

  if (listLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (listError) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити розклад"
        action={
          <Button
            type="link"
            size="small"
            onClick={() =>
              void (kind === 'PRACTICE' ? practiceQuery.refetch() : theoryQuery.refetch())
            }
          >
            Спробувати ще
          </Button>
        }
      />
    );
  }

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Розклад
          </Title>
          <Text type="secondary">
            {kind === 'PRACTICE'
              ? 'Практику студент бронює сам зі слотів графіка інструктора.'
              : 'Очне заняття: група, дата і урок курсу. Відео YouTube студент дивиться сам у матеріалах цього уроку.'}
          </Text>
        </Flex>
        <Flex gap={8} wrap>
          {kind === 'PRACTICE' ? (
            <Button onClick={() => navigate('/admin/instructor-schedule')}>
              Графік інструкторів
            </Button>
          ) : (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsTheoryOpen(true)}>
              Нове заняття
            </Button>
          )}
        </Flex>
      </Flex>

      <Flex gap={12} wrap align="center">
        <Segmented<ScheduleLayout>
          value={layout}
          block={isMobile}
          onChange={setLayout}
          options={[
            { label: 'Календар', value: 'calendar', icon: <CalendarOutlined /> },
            { label: 'Таблиця', value: 'table', icon: <UnorderedListOutlined /> },
          ]}
          style={isMobile ? { width: '100%' } : undefined}
        />
        <Radio.Group
          value={kind}
          onChange={(event) => {
            setKind(event.target.value as ScheduleKind);
            setSelectedPractice(null);
            setSelectedTheory(null);
            setStatus('ALL');
            setInstructorId(undefined);
            setTeacherId(undefined);
          }}
        >
          <Radio value="THEORY">Теорія</Radio>
          <Radio value="PRACTICE">Практика</Radio>
        </Radio.Group>
        {kind === 'PRACTICE' ? (
          <Select
            allowClear
            placeholder="Інструктор"
            style={{ minWidth: isMobile ? '100%' : 220, width: isMobile ? '100%' : undefined }}
            value={instructorId}
            options={instructors}
            onChange={setInstructorId}
          />
        ) : (
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Викладач"
            style={{ minWidth: isMobile ? '100%' : 220, width: isMobile ? '100%' : undefined }}
            loading={teachersQuery.isLoading}
            value={teacherId}
            options={teachers}
            onChange={setTeacherId}
          />
        )}
        <Select
          style={{ minWidth: isMobile ? '100%' : 180, width: isMobile ? '100%' : undefined }}
          value={status}
          options={STATUS_OPTIONS}
          onChange={setStatus}
        />
      </Flex>

      <Card>
        {layout === 'calendar' ? (
          <ScheduleCalendar
            cursor={cursor}
            mode={mode}
            timeZone={timeZone}
            entries={entries}
            onCursorChange={setCursor}
            onModeChange={setMode}
            onSelect={selectLesson}
          />
        ) : (
          <Flex vertical gap={12}>
            <Flex align="center" justify="space-between" gap={12} wrap>
              <Flex align="center" gap={8} wrap>
                <Button
                  icon={<LeftOutlined />}
                  onClick={() => setCursor(shiftCursor(cursor, mode, -1))}
                />
                <Button
                  onClick={() =>
                    setCursor(wallClockInTimeZone(new Date().toISOString(), timeZone).date)
                  }
                >
                  Сьогодні
                </Button>
                <Button
                  icon={<RightOutlined />}
                  onClick={() => setCursor(shiftCursor(cursor, mode, 1))}
                />
                <Text strong>{formatViewTitle(cursor, mode)}</Text>
              </Flex>
              <Segmented
                value={mode}
                block={isMobile}
                onChange={(value) => setMode(value as ScheduleViewMode)}
                options={[
                  { label: 'День', value: 'day' },
                  { label: 'Тиждень', value: 'week' },
                  { label: 'Місяць', value: 'month' },
                ]}
                style={isMobile ? { width: '100%' } : undefined}
              />
            </Flex>

            {kind === 'THEORY' ? (
              isMobile ? (
                <List
                  split={false}
                  dataSource={sortedTheory}
                  locale={{ emptyText: 'Немає теоретичних занять у цьому періоді' }}
                  renderItem={(row) => {
                    const format = theoryLessonFormat(row);
                    return (
                      <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => selectLesson(row.id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              selectLesson(row.id);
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
                                {row.topic}
                              </Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                {formatLessonTime(row.scheduledAt, timeZone)}
                              </Text>
                              <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                                {row.group.name} · {personName(row.teacher)}
                              </Text>
                              <Flex gap={4} wrap>
                                <Tag
                                  color={LESSON_STATUS_COLORS[row.status]}
                                  style={{ marginInlineEnd: 0 }}
                                >
                                  {LESSON_STATUS_LABELS[row.status]}
                                </Tag>
                                {format ? (
                                  <Tag
                                    color={THEORY_FORMAT_COLORS[format]}
                                    style={{ marginInlineEnd: 0 }}
                                  >
                                    {THEORY_FORMAT_LABELS[format]}
                                  </Tag>
                                ) : null}
                              </Flex>
                            </Flex>
                            <div onClick={(event) => event.stopPropagation()}>
                              <Dropdown
                                trigger={['click']}
                                menu={{
                                  items: [
                                    { key: 'open', label: 'Відкрити' },
                                    ...(row.status === 'SCHEDULED'
                                      ? [
                                          { key: 'edit', label: 'Редагувати' },
                                          { key: 'move', label: 'Перенести' },
                                          { key: 'cancel', label: 'Скасувати', danger: true },
                                        ]
                                      : []),
                                    { key: 'delete', label: 'Видалити', danger: true },
                                  ],
                                  onClick: ({ key }) => {
                                    if (key === 'open') selectLesson(row.id);
                                    if (key === 'edit') {
                                      selectLesson(row.id);
                                      setEditingTheory(row);
                                    }
                                    if (key === 'move') {
                                      selectLesson(row.id);
                                      setActionError(null);
                                      setMovingTheory(row);
                                    }
                                    if (key === 'cancel') {
                                      selectLesson(row.id);
                                      setCancellingTheory(row);
                                    }
                                    if (key === 'delete') removeTheory(row);
                                  },
                                }}
                              >
                                <Button
                                  type="text"
                                  size="small"
                                  icon={<EllipsisOutlined />}
                                  aria-label={`Дії для ${row.topic}`}
                                />
                              </Dropdown>
                            </div>
                          </Flex>
                        </div>
                      </List.Item>
                    );
                  }}
                />
              ) : (
                <Table<TheoryLesson>
                  rowKey="id"
                  tableLayout="fixed"
                  rowSelection={rowSelection}
                  dataSource={sortedTheory}
                  pagination={{
                    pageSize: DEFAULT_TABLE_PAGE_SIZE,
                    showSizeChanger: false,
                  }}
                  locale={{ emptyText: 'Немає теоретичних занять у цьому періоді' }}
                  onRow={(row) => ({
                    onClick: () => selectLesson(row.id),
                    style: { cursor: 'pointer' },
                  })}
                  columns={[
                    {
                      title: 'Дата',
                      key: 'when',
                      width: 180,
                      render: (_, row) => formatLessonTime(row.scheduledAt, timeZone),
                    },
                    {
                      title: 'Тема',
                      dataIndex: 'topic',
                      ellipsis: true,
                      render: (value: string, row) => {
                        const format = theoryLessonFormat(row);
                        return (
                          <Flex vertical gap={2}>
                            <Text>{value}</Text>
                            {format ? (
                              <Tag
                                color={THEORY_FORMAT_COLORS[format]}
                                style={{ width: 'fit-content', marginInlineEnd: 0 }}
                              >
                                {THEORY_FORMAT_LABELS[format]}
                              </Tag>
                            ) : null}
                          </Flex>
                        );
                      },
                    },
                    {
                      title: 'Група',
                      key: 'group',
                      ellipsis: true,
                      responsive: ['md'],
                      render: (_, row) => row.group.name,
                    },
                    {
                      title: 'Викладач',
                      key: 'teacher',
                      ellipsis: true,
                      responsive: ['lg'],
                      render: (_, row) => personName(row.teacher),
                    },
                    {
                      title: 'Статус',
                      dataIndex: 'status',
                      width: 140,
                      render: (value: LessonStatus) => (
                        <Tag color={LESSON_STATUS_COLORS[value]}>
                          {LESSON_STATUS_LABELS[value]}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Дії',
                      key: 'actions',
                      width: 64,
                      render: (_, row) => {
                        const items = [
                          { key: 'open', label: 'Відкрити' },
                          ...(row.status === 'SCHEDULED'
                            ? [
                                { key: 'edit', label: 'Редагувати' },
                                { key: 'move', label: 'Перенести' },
                                { key: 'cancel', label: 'Скасувати', danger: true },
                              ]
                            : []),
                          { key: 'delete', label: 'Видалити', danger: true },
                        ];
                        return (
                          <Flex justify="end" onClick={(event) => event.stopPropagation()}>
                            <Dropdown
                              trigger={['click']}
                              menu={{
                                items,
                                onClick: ({ key }) => {
                                  if (key === 'open') selectLesson(row.id);
                                  if (key === 'edit') {
                                    selectLesson(row.id);
                                    setEditingTheory(row);
                                  }
                                  if (key === 'move') {
                                    selectLesson(row.id);
                                    setActionError(null);
                                    setMovingTheory(row);
                                  }
                                  if (key === 'cancel') {
                                    selectLesson(row.id);
                                    setCancellingTheory(row);
                                  }
                                  if (key === 'delete') removeTheory(row);
                                },
                              }}
                            >
                              <Button
                                type="text"
                                icon={<EllipsisOutlined />}
                                aria-label={`Дії для ${row.topic}`}
                              />
                            </Dropdown>
                          </Flex>
                        );
                      },
                    },
                  ]}
                />
              )
            ) : isMobile ? (
              <List
                split={false}
                dataSource={sortedPractice}
                locale={{ emptyText: 'Немає практичних занять у цьому періоді' }}
                renderItem={(row) => (
                  <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => selectLesson(row.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          selectLesson(row.id);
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
                            {personName(row.student) || 'Вільний слот'}
                          </Text>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {formatLessonTime(row.scheduledAt, timeZone)}
                          </Text>
                          <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                            {personName(row.instructor)}
                            {row.car?.plateNumber ? ` · ${row.car.plateNumber}` : ''}
                          </Text>
                          <Tag
                            color={LESSON_STATUS_COLORS[row.status]}
                            style={{ marginInlineEnd: 0, width: 'fit-content' }}
                          >
                            {LESSON_STATUS_LABELS[row.status]}
                          </Tag>
                        </Flex>
                        <div onClick={(event) => event.stopPropagation()}>
                          <Dropdown
                            trigger={['click']}
                            menu={{
                              items: [
                                { key: 'open', label: 'Відкрити' },
                                ...(row.status === 'SCHEDULED'
                                  ? [
                                      { key: 'move', label: 'Перенести' },
                                      { key: 'cancel', label: 'Скасувати', danger: true },
                                    ]
                                  : []),
                              ],
                              onClick: ({ key }) => {
                                if (key === 'open') selectLesson(row.id);
                                if (key === 'move') {
                                  selectLesson(row.id);
                                  setActionError(null);
                                  setMovingPractice(row);
                                }
                                if (key === 'cancel') {
                                  selectLesson(row.id);
                                  setCancellingPractice(row);
                                }
                              },
                            }}
                          >
                            <Button
                              type="text"
                              size="small"
                              icon={<EllipsisOutlined />}
                              aria-label={`Дії для заняття ${personName(row.student) || row.id}`}
                            />
                          </Dropdown>
                        </div>
                      </Flex>
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Table<PracticeLesson>
                rowKey="id"
                tableLayout="fixed"
                rowSelection={rowSelection}
                dataSource={sortedPractice}
                pagination={{
                  pageSize: DEFAULT_TABLE_PAGE_SIZE,
                  showSizeChanger: false,
                }}
                locale={{ emptyText: 'Немає практичних занять у цьому періоді' }}
                onRow={(row) => ({
                  onClick: () => selectLesson(row.id),
                  style: { cursor: 'pointer' },
                })}
                columns={[
                  {
                    title: 'Дата',
                    key: 'when',
                    width: 180,
                    render: (_, row) => formatLessonTime(row.scheduledAt, timeZone),
                  },
                  {
                    title: 'Студент',
                    key: 'student',
                    ellipsis: true,
                    render: (_, row) => personName(row.student) || '—',
                  },
                  {
                    title: 'Інструктор',
                    key: 'instructor',
                    ellipsis: true,
                    responsive: ['md'],
                    render: (_, row) => personName(row.instructor),
                  },
                  {
                    title: 'Авто',
                    key: 'car',
                    responsive: ['lg'],
                    render: (_, row) => row.car?.plateNumber ?? '—',
                  },
                  {
                    title: 'Статус',
                    dataIndex: 'status',
                    width: 140,
                    render: (value: LessonStatus) => (
                      <Tag color={LESSON_STATUS_COLORS[value]}>{LESSON_STATUS_LABELS[value]}</Tag>
                    ),
                  },
                  {
                    title: 'Дії',
                    key: 'actions',
                    width: 64,
                    render: (_, row) => {
                      const items = [
                        { key: 'open', label: 'Відкрити' },
                        ...(row.status === 'SCHEDULED'
                          ? [
                              { key: 'move', label: 'Перенести' },
                              { key: 'cancel', label: 'Скасувати', danger: true },
                            ]
                          : []),
                      ];
                      return (
                        <Flex justify="end" onClick={(event) => event.stopPropagation()}>
                          <Dropdown
                            trigger={['click']}
                            menu={{
                              items,
                              onClick: ({ key }) => {
                                if (key === 'open') selectLesson(row.id);
                                if (key === 'move') {
                                  selectLesson(row.id);
                                  setActionError(null);
                                  setMovingPractice(row);
                                }
                                if (key === 'cancel') {
                                  selectLesson(row.id);
                                  setCancellingPractice(row);
                                }
                              },
                            }}
                          >
                            <Button
                              type="text"
                              icon={<EllipsisOutlined />}
                              aria-label={`Дії для заняття ${personName(row.student) || row.id}`}
                            />
                          </Dropdown>
                        </Flex>
                      );
                    },
                  },
                ]}
              />
            )}
          </Flex>
        )}

        {layout === 'calendar' && !listLoading && !listError && entries.length === 0 ? (
          <Alert
            type="info"
            showIcon
            style={{ marginTop: 16 }}
            title={
              kind === 'THEORY'
                ? 'Немає теоретичних занять у цьому періоді'
                : 'Немає практичних занять у цьому періоді'
            }
            description={
              kind === 'THEORY'
                ? `Створіть заняття кнопкою «Нове заняття» або перевірте тиждень. Практика: ${practiceLessons.length} у вибраному діапазоні.`
                : `Слоти практики створюються в розділі практики / графіку інструкторів. Теорія: ${theoryLessons.length} у вибраному діапазоні.`
            }
          />
        ) : null}
      </Card>

      {kind === 'PRACTICE' ? (
        <>
          <PracticeDetailsModal
            lesson={selectedPractice}
            timezone={timeZone}
            onClose={() => setSelectedPractice(null)}
          />
          {selectedPractice?.status === 'SCHEDULED' ? (
            <Flex gap={8} wrap>
              <Button
                onClick={() => {
                  setActionError(null);
                  setMovingPractice(selectedPractice);
                }}
              >
                Перенести
              </Button>
              <Button danger onClick={() => setCancellingPractice(selectedPractice)}>
                Скасувати
              </Button>
            </Flex>
          ) : null}
        </>
      ) : null}

      {kind === 'THEORY' && selectedTheory ? (
        <Card title={selectedTheory.topic}>
          <Flex vertical gap={12}>
            {selectedTheoryCourseArchived ? (
              <Alert
                type="warning"
                showIcon
                title="Курс цього уроку вже в архіві"
                description="Архів курсу не прибирає заняття з розкладу. Щоб прибрати його з календаря, натисніть «Скасувати» або «Видалити»."
              />
            ) : null}
            <Flex vertical gap={4}>
              <Flex gap={8} wrap align="center">
                <Text>{selectedTheory.group.name}</Text>
                {selectedTheoryFormat ? (
                  <Tag color={THEORY_FORMAT_COLORS[selectedTheoryFormat]}>
                    {THEORY_FORMAT_LABELS[selectedTheoryFormat]}
                  </Tag>
                ) : null}
              </Flex>
              <Text type="secondary">{personName(selectedTheory.teacher)}</Text>
              <Text type="secondary">{formatLessonTime(selectedTheory.scheduledAt, timeZone)}</Text>
              <Text type="secondary">{LESSON_STATUS_LABELS[selectedTheory.status]}</Text>
              {selectedTheory.classroom ? (
                <Text type="secondary">Аудиторія: {selectedTheory.classroom}</Text>
              ) : null}
              {selectedTheory.onlineLink ? (
                <Text type="secondary">
                  Стрім / запис:{' '}
                  <a href={selectedTheory.onlineLink} target="_blank" rel="noreferrer">
                    {selectedTheory.onlineLink}
                  </a>
                </Text>
              ) : null}
            </Flex>
            <Flex gap={8} wrap>
              {selectedTheory.status === 'SCHEDULED' ? (
                <>
                  <Button onClick={() => setEditingTheory(selectedTheory)}>Редагувати</Button>
                  <Button
                    onClick={() => {
                      setActionError(null);
                      setMovingTheory(selectedTheory);
                    }}
                  >
                    Перенести
                  </Button>
                  <Button danger onClick={() => setCancellingTheory(selectedTheory)}>
                    Скасувати
                  </Button>
                </>
              ) : null}
              <Button danger onClick={() => removeTheory(selectedTheory)}>
                Видалити
              </Button>
            </Flex>
          </Flex>
        </Card>
      ) : null}

      <CreateTheoryLessonModal
        open={isTheoryOpen}
        isSending={isCreatingTheory}
        onClose={() => setIsTheoryOpen(false)}
        onSubmit={async (values) => {
          try {
            const lesson = await createTheory({
              groupId: values.groupId,
              topic: values.topic.trim(),
              courseLessonId: values.courseLessonId,
              delivery: 'CLASSROOM',
              classroom: values.classroom.trim(),
              scheduledAt: toSchoolDateTimeIso(
                values.scheduledAt.format('YYYY-MM-DD'),
                values.scheduledAt.format('HH:mm'),
                timeZone,
              ),
              durationMin: values.durationMin,
            }).unwrap();
            message.success('Теоретичне заняття створено');
            setIsTheoryOpen(false);
            setKind('THEORY');
            setSelectedTheory(lesson);
          } catch (error: unknown) {
            const parsed = readLessonActionError(error, 'Не вдалося створити заняття');
            message.error(parsed.detail ? `${parsed.title} ${parsed.detail}` : parsed.title);
          }
        }}
      />

      <EditTheoryLessonModal
        open={Boolean(editingTheory)}
        isSending={isUpdatingTheory}
        topic={editingTheory?.topic}
        durationMin={editingTheory?.durationMin}
        onClose={() => setEditingTheory(null)}
        onSubmit={async (body) => {
          if (!editingTheory) return;
          try {
            const lesson = await updateTheory({
              id: editingTheory.id,
              body: {
                topic: body.topic,
                durationMin: body.durationMin,
              },
            }).unwrap();
            setSelectedTheory(lesson);
            setEditingTheory(null);
            message.success('Теоретичне заняття оновлено');
          } catch (error: unknown) {
            const parsed = readLessonActionError(error, 'Не вдалося оновити заняття');
            message.error(parsed.detail ? `${parsed.title} ${parsed.detail}` : parsed.title);
          }
        }}
      />

      <RescheduleLessonModal
        open={Boolean(movingPractice || movingTheory)}
        isSending={isMovingPractice || isMovingTheory}
        timezone={timeZone}
        scheduledAt={movingPractice?.scheduledAt ?? movingTheory?.scheduledAt}
        durationMin={movingPractice?.durationMin ?? movingTheory?.durationMin}
        groupStartDate={movingTheory ? movingGroup?.startDate : null}
        groupEndDate={movingTheory ? movingGroup?.endDate : null}
        error={actionError}
        onClose={() => {
          setMovingPractice(null);
          setMovingTheory(null);
          setActionError(null);
        }}
        onSubmit={async (body) => {
          try {
            if (movingPractice) {
              await reschedulePractice({ id: movingPractice.id, body }).unwrap();
              setMovingPractice(null);
              setSelectedPractice(null);
            } else if (movingTheory) {
              const lesson = await rescheduleTheory({ id: movingTheory.id, body }).unwrap();
              setMovingTheory(null);
              setSelectedTheory(lesson);
            }
            message.success('Заняття перенесено');
            setActionError(null);
          } catch (error: unknown) {
            setActionError(readLessonActionError(error, 'Не вдалося перенести заняття'));
          }
        }}
      />

      <CancelLessonModal
        open={Boolean(cancellingPractice || cancellingTheory)}
        isSending={isCancellingPractice || isCancellingTheory}
        onClose={() => {
          setCancellingPractice(null);
          setCancellingTheory(null);
        }}
        onSubmit={async (reason) => {
          try {
            if (cancellingPractice) {
              await cancelPractice({ id: cancellingPractice.id, body: { reason } }).unwrap();
              setCancellingPractice(null);
              setSelectedPractice(null);
            } else if (cancellingTheory) {
              const lesson = await cancelTheory({
                id: cancellingTheory.id,
                body: { reason },
              }).unwrap();
              setCancellingTheory(null);
              setSelectedTheory(lesson);
            }
            message.success('Заняття скасовано');
          } catch (error: unknown) {
            message.error(getApiErrorMessage(error, 'Не вдалося скасувати заняття'));
          }
        }}
      />
    </Flex>
  );
};
