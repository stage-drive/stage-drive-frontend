import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Flex, Grid, Skeleton, Typography } from 'antd';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { LESSON_STATUS_LABELS } from '@/modules/practice/constants';
import { personName } from '@/modules/practice/utils/practiceRules';
import { ScheduleCalendar, type ScheduleEntry } from '@/modules/schedule/components/ScheduleCalendar';
import { boundsForView, todayKey, type ScheduleViewMode } from '@/modules/schedule/utils/calendarRange';
import { useGetMyLessonsQuery, type PracticeLesson } from '@/store/api/endpoints/lessonsApi';

const { Text, Title } = Typography;

export const InstructorSchedulePage = () => {
  const screens = Grid.useBreakpoint();
  const [mode, setMode] = useState<ScheduleViewMode>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      ? 'day'
      : 'week',
  );
  const [cursor, setCursor] = useState(() => todayKey('Europe/Kyiv'));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if (!screens.md) setMode((prev) => (prev === 'week' ? 'day' : prev));
  }, [screens.md]);
  const bounds = useMemo(() => boundsForView(cursor, mode, 'Europe/Kyiv'), [cursor, mode]);
  const { data, isLoading, isError, refetch } = useGetMyLessonsQuery({
    ...bounds,
    type: 'PRACTICE',
    includeCancelled: true,
  });
  const timeZone = data?.timezone ?? 'Europe/Kyiv';
  const lessons = useMemo(
    () => (data?.items ?? []).filter((item): item is PracticeLesson => item.type === 'PRACTICE'),
    [data],
  );
  const selected = lessons.find((lesson) => lesson.id === selectedId) ?? null;
  const entries: ScheduleEntry[] = lessons.map((lesson) => ({
    id: lesson.id,
    type: 'PRACTICE',
    status: lesson.status,
    title: personName(lesson.student),
    meta: lesson.car?.plateNumber ?? '',
    scheduledAt: lesson.scheduledAt,
    durationMin: lesson.durationMin,
    location: lesson.meetingPlace,
  }));

  if (isLoading && !data) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити розклад"
        action={
          <Button type="link" size="small" onClick={() => void refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  return (
    <Flex vertical gap={16}>
      <Title level={3} style={{ margin: 0 }}>
        Мій розклад
      </Title>
      <Card>
        <ScheduleCalendar
          cursor={cursor}
          mode={mode}
          timeZone={timeZone}
          entries={entries}
          onCursorChange={setCursor}
          onModeChange={setMode}
          onSelect={setSelectedId}
        />
      </Card>
      {selected ? (
        <Card title={personName(selected.student)}>
          <Flex vertical gap={4}>
            <Text>{LESSON_STATUS_LABELS[selected.status]}</Text>
            <Text type="secondary">{formatLessonTime(selected.scheduledAt, timeZone)}</Text>
            {selected.car ? <Text type="secondary">{selected.car.plateNumber}</Text> : null}
            {selected.meetingPlace ? <Text type="secondary">{selected.meetingPlace}</Text> : null}
          </Flex>
        </Card>
      ) : null}
    </Flex>
  );
};
