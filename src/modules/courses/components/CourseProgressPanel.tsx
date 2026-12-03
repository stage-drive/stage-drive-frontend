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
}

export const CourseProgressPanel = ({
  title = 'Прогрес теорії',
  courseName,
  progress,
  isLoading,
  isError,
  emptyText = 'Теоретичний курс ще не призначено групі',
  extra,
}: CourseProgressPanelProps) => {
  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 3 }} />;
  }

  if (isError) {
    return <Empty description="Не вдалося завантажити прогрес курсу" />;
  }

  if (!progress) {
    return <Empty description={emptyText} />;
  }

  const completedLessons = (progress.lessons ?? []).filter((item) => item.completed);

  return (
    <Flex vertical gap={12}>
      <Flex align="center" justify="space-between" gap={8} wrap>
        <Flex vertical gap={2}>
          <Title level={5} style={{ margin: 0 }}>
            {title}
          </Title>
          {courseName ? <Text type="secondary">{courseName}</Text> : null}
        </Flex>
        {extra}
      </Flex>
      <Progress percent={Math.round(progress.percent)} status={progress.percent >= 100 ? 'success' : 'active'} />
      <Text type="secondary">
        Пройдено {progress.completedLessonCount} з {progress.totalLessonCount} уроків
      </Text>
      {completedLessons.length > 0 ? (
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
