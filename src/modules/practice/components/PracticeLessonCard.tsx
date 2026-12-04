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

  return (
    <Card
      id={practiceLessonDomId(lesson.id)}
      style={highlighted ? { borderColor: 'var(--ant-color-primary)' } : undefined}
    >
      <Flex justify="space-between" gap={16} wrap>
        <Flex vertical gap={4}>
          <Flex gap={8} wrap>
            <Tag color={LESSON_STATUS_COLORS[lesson.status]}>{LESSON_STATUS_LABELS[lesson.status]}</Tag>
            {lesson.bookingStatus ? (
              <Tag color={BOOKING_STATUS_COLORS[lesson.bookingStatus] ?? 'default'}>
                {BOOKING_STATUS_LABELS[lesson.bookingStatus] ?? lesson.bookingStatus}
              </Tag>
            ) : null}
            <Tag>{formatDuration(lesson.durationMin)}</Tag>
          </Flex>
          {showStudent ? <Text strong>{personName(lesson.student)}</Text> : null}
          <Text type="secondary">{personName(lesson.instructor)}</Text>
          <Text type="secondary">
            {lesson.car
              ? `${lesson.car.plateNumber} · ${lesson.car.category} · ${TRANSMISSION_LABELS[lesson.car.transmission]}`
              : 'Автомобіль не вказано'}
          </Text>
          <Text type="secondary">{lesson.meetingPlace?.trim() || 'Місце зустрічі не вказано'}</Text>
          <Text type="secondary">{formatLessonTime(lesson.scheduledAt, timezone)}</Text>
          {instructorNote ? <Text>{instructorNote}</Text> : null}
          {comment ? <Text>Коментар: {comment}</Text> : null}
        </Flex>
        {actions ? <Flex gap={8} wrap>{actions}</Flex> : null}
      </Flex>
    </Card>
  );
};
