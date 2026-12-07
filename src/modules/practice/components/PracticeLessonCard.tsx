import type { ReactNode } from 'react';
import { Card, Flex, Tag, Typography } from 'antd';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import {
  BOOKING_STATUS_COLORS,
  BOOKING_STATUS_LABELS,
  LESSON_STATUS_COLORS,
  LESSON_STATUS_LABELS,
} from '@/modules/practice/constants';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import {
  formatDuration,
  instructorCancelledText,
  lessonComment,
  personName,
} from '@/modules/practice/utils/practiceRules';
import type { PracticeLesson } from '@/store/api/endpoints/lessonsApi';

const { Text } = Typography;

interface PracticeLessonCardProps {
  lesson: PracticeLesson;
  timezone: string;
  showStudent?: boolean;
  highlighted?: boolean;
  actions?: ReactNode;
}

export const practiceLessonDomId = (id: string) => `practice-lesson-${id}`;

export const PracticeLessonCard = ({
  lesson,
  timezone,
  showStudent = true,
  highlighted = false,
  actions,
}: PracticeLessonCardProps) => {
  const comment = lessonComment(lesson);
  const instructorNote = instructorCancelledText(lesson, timezone);
  const carLabel = lesson.car
    ? `${lesson.car.plateNumber} · ${lesson.car.category} · ${TRANSMISSION_LABELS[lesson.car.transmission]}`
    : 'Автомобіль не вказано';
  const place = lesson.meetingPlace?.trim() || 'Місце зустрічі не вказано';

  return (
    <Card
      id={practiceLessonDomId(lesson.id)}
      size="small"
      hoverable
      style={{
        height: '100%',
        borderColor: highlighted ? 'var(--ant-color-primary)' : undefined,
      }}
      styles={{
        body: {
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        },
      }}
    >
      <Flex vertical gap={8} style={{ flex: 1, minWidth: 0 }}>
        <Text strong style={{ fontSize: 15 }}>
          {formatLessonTime(lesson.scheduledAt, timezone)}
        </Text>
        <Flex gap={6} wrap>
          <Tag color={LESSON_STATUS_COLORS[lesson.status]} style={{ marginInlineEnd: 0 }}>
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
          <Tag style={{ marginInlineEnd: 0 }}>{formatDuration(lesson.durationMin)}</Tag>
        </Flex>
        <Flex vertical gap={2}>
          {showStudent ? <Text>{personName(lesson.student)}</Text> : null}
          <Text type="secondary" style={{ fontSize: 13 }}>
            {personName(lesson.instructor)}
          </Text>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {carLabel}
          </Text>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {place}
          </Text>
        </Flex>
        {instructorNote ? <Text style={{ fontSize: 13 }}>{instructorNote}</Text> : null}
        {comment ? (
          <Text type="secondary" style={{ fontSize: 13 }}>
            Коментар: {comment}
          </Text>
        ) : null}
      </Flex>
      {actions ? (
        <Flex gap={8} wrap style={{ marginTop: 'auto' }}>
          {actions}
        </Flex>
      ) : null}
    </Card>
  );
};
