import { Link } from 'react-router-dom';
import { Alert, Button, Card, Descriptions, Flex, Skeleton, Typography } from 'antd';
import { CourseProgressPanel } from '@/modules/courses/components/CourseProgressPanel';
import { StudentCardHeader } from '@/modules/students/components/StudentCardHeader';
import { TRAINING_STATUS_LABELS, TRANSMISSION_LABELS } from '@/modules/students/constants';
import {
  useGetCourseProgressQuery,
  useGetCurrentCourseQuery,
} from '@/store/api/endpoints/coursesApi';
import { useGetStudentDashboardQuery } from '@/store/api/endpoints/dashboardApi';
import {
  resolveStudentGroupId,
  useGetMyStudentProfileQuery,
} from '@/store/api/endpoints/studentsApi';

const { Text, Title } = Typography;

export const MyLearningPage = () => {
  const { data: card, isLoading, isError, refetch } = useGetMyStudentProfileQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { data: dashboard } = useGetStudentDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const profile = card?.student;
  const groupId =
    resolveStudentGroupId(profile) ?? dashboard?.groups[0]?.id ?? undefined;
  const {
    data: currentCourse,
    isLoading: courseLoading,
  } = useGetCurrentCourseQuery(undefined, { skip: !groupId });
  const courseId = (currentCourse as { id?: string } | undefined)?.id ?? '';
  const courseName = (currentCourse as { name?: string } | undefined)?.name ?? null;
  const {
    data: progress,
    isLoading: progressLoading,
    isError: progressError,
  } = useGetCourseProgressQuery(courseId, { skip: !courseId });

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (isError || !card) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити дані навчання"
        action={
          <Button type="link" size="small" onClick={() => void refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  const group =
    dashboard?.groups.find((item) => item.id === groupId) ??
    dashboard?.groups[0] ??
    (profile?.group?.id
      ? { id: profile.group.id, name: profile.group.name ?? 'Групу призначено' }
      : undefined);
  const practiceCar = profile?.car;
  const hasGroup = Boolean(groupId || group);

  return (
    <Flex vertical gap={24}>
      <Title level={3} style={{ margin: 0 }}>
        Моє навчання
      </Title>

      {!hasGroup ? (
        <Alert
          type="info"
          showIcon
          title="Вас ще не додано до навчальної групи."
          description="Теоретичний курс і тести закриті, доки вас не додадуть до групи з призначеним курсом."
        />
      ) : null}

      <Card>
        <Flex vertical gap={20}>
          <StudentCardHeader card={card} />
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Навчальна група">
              {group?.name ? (
                group.name
              ) : hasGroup ? (
                'Групу призначено'
              ) : (
                <Text type="secondary">Навчальну групу не призначено</Text>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Статус навчання">
              {profile?.trainingStatus
                ? TRAINING_STATUS_LABELS[profile.trainingStatus]
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Категорія">
              {profile?.category ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Коробка передач">
              {profile?.transmission ? TRANSMISSION_LABELS[profile.transmission] : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Інструктор">
              {profile?.instructorId || profile?.instructor ? (
                profile.instructor
                  ? `${profile.instructor.lastName} ${profile.instructor.firstName}`
                  : 'Інструктора призначено'
              ) : (
                <Text type="secondary">Інструктора не призначено</Text>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Автомобіль">
              {practiceCar ? (
                `${practiceCar.plateNumber} · ${practiceCar.category} · ${TRANSMISSION_LABELS[practiceCar.transmission]}`
              ) : (
                <Text type="secondary">Автомобіль не призначено</Text>
              )}
            </Descriptions.Item>
          </Descriptions>

          <CourseProgressPanel
            courseName={courseName}
            progress={progress}
            isLoading={Boolean(groupId) && (courseLoading || progressLoading)}
            isError={Boolean(courseId) && progressError}
            emptyText={
              hasGroup
                ? 'Теоретичний курс ще не доступний для вашої групи'
                : 'Прогрес з’явиться після призначення до групи з курсом'
            }
            extra={
              courseId ? (
                <Link to="/student/theory">
                  <Button type="link">Відкрити курс</Button>
                </Link>
              ) : null
            }
          />
        </Flex>
      </Card>
    </Flex>
  );
};
