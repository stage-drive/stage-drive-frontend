import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Flex, Skeleton, Tag, Typography } from 'antd';
import { ScheduleCalendar, type ScheduleEntry } from '@/modules/schedule/components/ScheduleCalendar';
import { TheoryLessonContentModal } from '@/modules/schedule/components/TheoryLessonContentModal';
import { boundsForView, todayKey, type ScheduleViewMode } from '@/modules/schedule/utils/calendarRange';
import {
  THEORY_FORMAT_COLORS,
  THEORY_FORMAT_LABELS,
  theoryLessonFormat,
} from '@/modules/schedule/utils/theoryFormat';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { LESSON_STATUS_LABELS } from '@/modules/practice/constants';
import { useGetMyLessonsQuery, type TheoryLesson } from '@/store/api/endpoints/lessonsApi';

const { Text, Title } = Typography;

export const TeacherSchedulePage = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<ScheduleViewMode>('week');
  const [cursor, setCursor] = useState(() => todayKey('Europe/Kyiv'));
  const [selected, setSelected] = useState<TheoryLesson | null>(null);
  const [contentId, setContentId] = useState<string | null>(null);
  const bounds = useMemo(() => boundsForView(cursor, mode, 'Europe/Kyiv'), [cursor, mode]);
  const { data, isLoading, isError, refetch } = useGetMyLessonsQuery({
    ...bounds,
    type: 'THEORY',
    includeCancelled: true,
  });
  const timeZone = data?.timezone ?? 'Europe/Kyiv';
  const lessons = useMemo(
    () => (data?.items ?? []).filter((item): item is TheoryLesson => item.type === 'THEORY'),
    [data],
  );
  const entries: ScheduleEntry[] = lessons.map((lesson) => ({
    id: lesson.id,
    type: 'THEORY',
    status: lesson.status,
    title: lesson.group.name,
    meta: lesson.topic,
    scheduledAt: lesson.scheduledAt,
    durationMin: lesson.durationMin,
    location: lesson.classroom,
    format: theoryLessonFormat(lesson),
  }));
  const selectedFormat = selected ? theoryLessonFormat(selected) : null;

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
          onSelect={(id) => setSelected(lessons.find((lesson) => lesson.id === id) ?? null)}
        />
      </Card>
      {selected ? (
        <Card title={selected.topic}>
          <Flex vertical gap={4}>
            <Flex gap={8} wrap align="center">
              <Text>{selected.group.name}</Text>
              {selectedFormat ? (
                <Tag color={THEORY_FORMAT_COLORS[selectedFormat]}>
                  {THEORY_FORMAT_LABELS[selectedFormat]}
                </Tag>
              ) : null}
            </Flex>
            <Text type="secondary">{formatLessonTime(selected.scheduledAt, timeZone)}</Text>
            <Text type="secondary">{LESSON_STATUS_LABELS[selected.status]}</Text>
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
          </Flex>
          <Flex gap={8} wrap style={{ marginTop: 12 }}>
            <Button onClick={() => setContentId(selected.id)}>Матеріали</Button>
            <Button
              type="primary"
              onClick={() => navigate(`/teacher/attendance/${selected.id}`)}
            >
              Журнал відвідуваності
            </Button>
          </Flex>
        </Card>
      ) : null}
      <TheoryLessonContentModal lessonId={contentId} onClose={() => setContentId(null)} />
    </Flex>
  );
};
