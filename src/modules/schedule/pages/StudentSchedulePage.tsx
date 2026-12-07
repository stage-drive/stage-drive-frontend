import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Flex, Grid, Skeleton, Tag, Typography } from 'antd';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { LESSON_STATUS_LABELS } from '@/modules/practice/constants';
import {
  recentPracticeQuery,
  upcomingPracticeQuery,
  instructorCancelledText,
  personName,
} from '@/modules/practice/utils/practiceRules';
import { ScheduleCalendar, type ScheduleEntry } from '@/modules/schedule/components/ScheduleCalendar';
import { TheoryLessonContentModal } from '@/modules/schedule/components/TheoryLessonContentModal';
import { wallClockInTimeZone } from '@/modules/schedule/utils/lessonTime';
import { boundsForView, todayKey, type ScheduleViewMode } from '@/modules/schedule/utils/calendarRange';
import {
  THEORY_FORMAT_COLORS,
  THEORY_FORMAT_LABELS,
  theoryLessonFormat,
} from '@/modules/schedule/utils/theoryFormat';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import { useGetMyLessonsQuery, type ScheduleLessonItem } from '@/store/api/endpoints/lessonsApi';

const { Text, Title } = Typography;

const entryFromLesson = (lesson: ScheduleLessonItem): ScheduleEntry => {
  if (lesson.type === 'THEORY') {
    return {
      id: lesson.id,
      type: 'THEORY',
      status: lesson.status,
      title: lesson.group.name,
      meta: lesson.topic,
      scheduledAt: lesson.scheduledAt,
      durationMin: lesson.durationMin,
      location: lesson.classroom,
      format: theoryLessonFormat(lesson),
    };
  }
  return {
    id: lesson.id,
    type: 'PRACTICE',
    status: lesson.status,
    title: personName(lesson.instructor),
    meta: lesson.car?.plateNumber ?? '',
    scheduledAt: lesson.scheduledAt,
    durationMin: lesson.durationMin,
    location: lesson.meetingPlace,
  };
};

export const StudentSchedulePage = () => {
  const [searchParams] = useSearchParams();
  const focusLessonId = searchParams.get('lesson');
  const screens = Grid.useBreakpoint();
  const [mode, setMode] = useState<ScheduleViewMode>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      ? 'day'
      : 'week',
  );
  const [cursor, setCursor] = useState(() => todayKey('Europe/Kyiv'));
  useEffect(() => {
    if (!screens.md) setMode((prev) => (prev === 'week' ? 'day' : prev));
  }, [screens.md]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [contentId, setContentId] = useState<string | null>(null);
  const bounds = useMemo(() => boundsForView(cursor, mode, 'Europe/Kyiv'), [cursor, mode]);
  const focusRanges = useMemo(
    () => ({
      past: { ...recentPracticeQuery(), type: 'THEORY' as const },
      future: { ...upcomingPracticeQuery(), type: 'THEORY' as const },
    }),
    [],
  );
  const { data, isLoading, isError, refetch } = useGetMyLessonsQuery({
    ...bounds,
    includeCancelled: true,
  });
  const focusPast = useGetMyLessonsQuery(focusRanges.past, { skip: !focusLessonId });
  const focusFuture = useGetMyLessonsQuery(focusRanges.future, { skip: !focusLessonId });
  const focusedLesson = useMemo(() => {
    if (!focusLessonId) return null;
    return (
      [...(focusPast.data?.items ?? []), ...(focusFuture.data?.items ?? [])].find(
        (item) => item.id === focusLessonId,
      ) ?? null
    );
  }, [focusFuture.data, focusLessonId, focusPast.data]);
  const focusMissing =
    Boolean(focusLessonId) &&
    focusPast.isSuccess &&
    focusFuture.isSuccess &&
    !focusedLesson;

  useEffect(() => {
    if (!focusedLesson) return;
    const zone = focusPast.data?.timezone ?? focusFuture.data?.timezone ?? 'Europe/Kyiv';
    setCursor(wallClockInTimeZone(focusedLesson.scheduledAt, zone).date);
    setSelectedId(focusedLesson.id);
  }, [focusFuture.data?.timezone, focusPast.data?.timezone, focusedLesson]);
  const timeZone = data?.timezone ?? 'Europe/Kyiv';
  const selected = data?.items.find((lesson) => lesson.id === selectedId) ?? null;
  const selectedTheoryFormat =
    selected?.type === 'THEORY' ? theoryLessonFormat(selected) : null;
  const cancelNote =
    selected?.type === 'PRACTICE' ? instructorCancelledText(selected, timeZone) : null;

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
      {focusMissing ? (
        <Alert
          type="info"
          showIcon
          title="Заняття зі сповіщення не знайдено в розкладі за останні два місяці"
        />
      ) : null}
      <Card>
        <ScheduleCalendar
          cursor={cursor}
          mode={mode}
          timeZone={timeZone}
          entries={data.items.map(entryFromLesson)}
          onCursorChange={setCursor}
          onModeChange={setMode}
          onSelect={setSelectedId}
        />
      </Card>
      {selected ? (
        <Card title={selected.type === 'THEORY' ? selected.topic : 'Практичне заняття'}>
          <Flex vertical gap={4}>
            <Text>{LESSON_STATUS_LABELS[selected.status]}</Text>
            <Text type="secondary">{formatLessonTime(selected.scheduledAt, timeZone)}</Text>
            {selected.type === 'THEORY' ? (
              <>
                <Flex gap={8} wrap align="center">
                  <Text type="secondary">
                    {selected.group.name} · {selected.teacher.lastName} {selected.teacher.firstName}
                  </Text>
                  {selectedTheoryFormat ? (
                    <Tag color={THEORY_FORMAT_COLORS[selectedTheoryFormat]}>
                      {THEORY_FORMAT_LABELS[selectedTheoryFormat]}
                    </Tag>
                  ) : null}
                </Flex>
                {selected.classroom ? (
                  <Text type="secondary">Аудиторія: {selected.classroom}</Text>
                ) : null}
                {selected.onlineLink ? (
                  <Text type="secondary">
                    Стрім / запис:{' '}
                    <a href={selected.onlineLink} target="_blank" rel="noreferrer">
                      {selected.onlineLink}
                    </a>
                  </Text>
                ) : null}
              </>
            ) : (
              <>
                <Text>{personName(selected.instructor)}</Text>
                {selected.car ? (
                  <Text type="secondary">
                    {selected.car.plateNumber} · {selected.car.category} ·{' '}
                    {TRANSMISSION_LABELS[selected.car.transmission]}
                  </Text>
                ) : null}
                {selected.meetingPlace ? <Text type="secondary">{selected.meetingPlace}</Text> : null}
                {cancelNote ? <Text>{cancelNote}</Text> : null}
              </>
            )}
          </Flex>
          {selected.type === 'THEORY' ? (
            <Button style={{ marginTop: 12 }} onClick={() => setContentId(selected.id)}>
              Матеріали
            </Button>
          ) : null}
        </Card>
      ) : null}
      <TheoryLessonContentModal lessonId={contentId} onClose={() => setContentId(null)} />
    </Flex>
  );
};
