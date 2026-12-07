import type { ReactNode } from 'react';
import { Empty, Flex, Progress, Skeleton, Tag, Typography } from 'antd';
import type { CourseProgress } from '@/store/api/endpoints/coursesApi';

const { Text, Title } = Typography;

interface CourseProgressPanelProps {
  title?: string;
  courseName?: string | null;
  progress?: CourseProgress;
  isLoading?: boolean;
  isError?: boolean;
  emptyText?: string;
  extra?: ReactNode;
  /** Показувати окремі теги уроків лише якщо їх небагато. */
  compact?: boolean;
}

export const CourseProgressPanel = ({
  title = 'Прогрес теорії',
  courseName,
  progress,
  isLoading,
  isError,
  emptyText = 'Теоретичний курс ще не призначено групі',
  extra,
  compact = true,
}: CourseProgressPanelProps) => {
  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 2 }} />;
  }

  if (isError) {
    return <Empty description="Не вдалося завантажити прогрес курсу" />;
  }

  if (!progress) {
    return <Empty description={emptyText} image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  }

  const percent = Math.round(progress.percent);
  const done = percent >= 100;
  const completedLessons = (progress.lessons ?? []).filter((item) => item.completed);
  const showTags = !compact && completedLessons.length > 0 && completedLessons.length <= 12;

  return (
    <Flex vertical gap={10}>
      <Flex align="center" justify="space-between" gap={8} wrap>
        <Flex vertical gap={2} style={{ minWidth: 0 }}>
          <Flex align="center" gap={8} wrap>
            <Title level={5} style={{ margin: 0 }}>
              {title}
            </Title>
            {done ? <Tag color="success">Завершено</Tag> : null}
          </Flex>
          {courseName ? (
            <Text type="secondary" ellipsis>
              {courseName}
            </Text>
          ) : null}
        </Flex>
        {extra}
      </Flex>
      <Flex align="center" gap={12}>
        <Progress
          percent={percent}
          status={done ? 'success' : 'active'}
          showInfo={false}
          style={{ flex: 1, margin: 0 }}
        />
        <Text strong style={{ minWidth: 44, textAlign: 'right' }}>
          {percent}%
        </Text>
      </Flex>
      <Text type="secondary" style={{ fontSize: 13 }}>
        Пройдено {progress.completedLessonCount} з {progress.totalLessonCount} уроків
      </Text>
      {showTags ? (
        <Flex gap={6} wrap>
          {completedLessons.map((item) => (
            <Tag key={item.lessonId} color="green">
              Урок пройдено
            </Tag>
          ))}
        </Flex>
      ) : null}
    </Flex>
  );
};
