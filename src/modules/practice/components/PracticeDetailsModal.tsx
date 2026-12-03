import { Descriptions, Modal, Typography } from 'antd';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { BOOKING_STATUS_LABELS, LESSON_STATUS_LABELS } from '@/modules/practice/constants';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import {
  formatDuration,
  formatPracticeHours,
  instructorCancelledText,
  lessonComment,
  personName,
} from '@/modules/practice/utils/practiceRules';
import type { PracticeLesson } from '@/store/api/endpoints/lessonsApi';

const { Text } = Typography;

interface PracticeDetailsModalProps {
  lesson: PracticeLesson | null;
  timezone: string;
  completedMinutes?: number;
  onClose: () => void;
}

export const PracticeDetailsModal = ({
  lesson,
  timezone,
  completedMinutes,
  onClose,
}: PracticeDetailsModalProps) => {
  const comment = lesson ? lessonComment(lesson) : '';
  const instructorNote = lesson ? instructorCancelledText(lesson, timezone) : null;

  return (
    <Modal
      centered
      title="Деталі заняття"
      open={Boolean(lesson)}
      footer={null}
      onCancel={onClose}
      destroyOnHidden
    >
      {lesson ? (
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="Дата і час">
            {formatLessonTime(lesson.scheduledAt, timezone)}
          </Descriptions.Item>
          <Descriptions.Item label="Тривалість">{formatDuration(lesson.durationMin)}</Descriptions.Item>
          <Descriptions.Item label="Статус">{LESSON_STATUS_LABELS[lesson.status]}</Descriptions.Item>
          {lesson.bookingStatus ? (
            <Descriptions.Item label="Бронювання">
              {BOOKING_STATUS_LABELS[lesson.bookingStatus] ?? lesson.bookingStatus}
            </Descriptions.Item>
          ) : null}
          <Descriptions.Item label="Студент">{personName(lesson.student)}</Descriptions.Item>
          <Descriptions.Item label="Інструктор">{personName(lesson.instructor)}</Descriptions.Item>
          <Descriptions.Item label="Автомобіль">
            {lesson.car ? lesson.car.plateNumber : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Категорія">{lesson.car?.category ?? '—'}</Descriptions.Item>
          <Descriptions.Item label="Коробка передач">
            {lesson.car ? TRANSMISSION_LABELS[lesson.car.transmission] : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Місце зустрічі">{lesson.meetingPlace?.trim() || '—'}</Descriptions.Item>
          <Descriptions.Item label="Коментар">{comment || '—'}</Descriptions.Item>
          <Descriptions.Item label="Результат">{LESSON_STATUS_LABELS[lesson.status]}</Descriptions.Item>
          {instructorNote ? (
            <Descriptions.Item label="Скасування">{instructorNote}</Descriptions.Item>
          ) : null}
          {lesson.student && completedMinutes !== undefined ? (
            <Descriptions.Item label="Прогрес студента">
              <Text>
                {formatPracticeHours(completedMinutes)} / 40 год
              </Text>
            </Descriptions.Item>
          ) : null}
        </Descriptions>
      ) : null}
    </Modal>
  );
};
