import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Flex, Skeleton, Typography } from 'antd';
import { CourseProgressPanel } from '@/modules/courses/components/CourseProgressPanel';
import { StudentCardHeader } from '@/modules/students/components/StudentCardHeader';
import { TRAINING_STATUS_LABELS, TRANSMISSION_LABELS } from '@/modules/students/constants';
import {
  useGetCourseProgressQuery,
  useGetCurrentCourseQuery,
  type CourseProgress,
} from '@/store/api/endpoints/coursesApi';
import { useGetStudentDashboardQuery } from '@/store/api/endpoints/dashboardApi';
import {
  resolveStudentGroupId,
  useGetMyStudentProfileQuery,
  type TrainingStatus,
} from '@/store/api/endpoints/studentsApi';

const { Text, Title } = Typography;

const THEORY_DONE_STATUSES = new Set<TrainingStatus>([
  'THEORY_COMPLETED',
  'PRACTICE',
  'EXAM',
  'GRADUATED',
]);

const infoGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
  gap: 12,
};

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
    isError: currentCourseError,
  } = useGetCurrentCourseQuery(undefined, { skip: !groupId });

  const theory = card?.theory;
  const theoryDone = Boolean(
    profile?.trainingStatus && THEORY_DONE_STATUSES.has(profile.trainingStatus),
  );
  const courseId =
    (currentCourse as { id?: string } | undefined)?.id ?? theory?.course?.id ?? '';
  const courseName =
    (currentCourse as { name?: string } | undefined)?.name ?? theory?.course?.name ?? null;

  const {
    data: courseProgress,
    isError: progressError,
  } = useGetCourseProgressQuery(courseId, {
    skip: !courseId || Boolean(currentCourseError && !theory?.course?.id),
  });

  const progress = useMemo<CourseProgress | undefined>(() => {
    if (courseProgress) {
      return {
        ...courseProgress,
        lessons: [],
      };
    }

    const fromMe = theory?.progress;
    if (fromMe && theory?.course?.id) {
      const total = fromMe.totalLessonCount || fromMe.lessons?.length || 0;
      if (theoryDone && (fromMe.percent < 100 || fromMe.completedLessonCount < total)) {
        return {
          courseId: theory.course.id,
          completedLessonCount: total,
          totalLessonCount: total,
          percent: 100,
          lessons: [],
        };
      }
      return {
        courseId: theory.course.id,
        completedLessonCount: fromMe.completedLessonCount,
        totalLessonCount: total,
        percent: fromMe.percent,
        lessons: [],
      };
    }

    if (theoryDone && theory?.course?.id) {
      return {
        courseId: theory.course.id,
        completedLessonCount: 1,
        totalLessonCount: 1,
        percent: 100,
        lessons: [],
      };
    }

    return undefined;
  }, [courseProgress, theory, theoryDone]);

  if (isLoading) {
    return (
      <Card size="small">
        <Skeleton active paragraph={{ rows: 5 }} />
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
  const canOpenCourse = Boolean(courseId) && !currentCourseError;
  const instructorName = profile?.instructor
    ? `${profile.instructor.lastName} ${profile.instructor.firstName}`
    : profile?.instructorId
      ? 'Призначено'
      : 'Не призначено';

  return (
    <Flex vertical gap={12}>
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

      <Card size="small">
        <StudentCardHeader card={card} />
      </Card>

      <div style={infoGridStyle}>
        <InfoTile
          label="Група"
          value={group?.name ?? (hasGroup ? 'Призначено' : 'Не призначено')}
        />
        <InfoTile
          label="Статус"
          value={
            profile?.trainingStatus
              ? TRAINING_STATUS_LABELS[profile.trainingStatus]
              : '—'
          }
        />
        <InfoTile label="Категорія" value={profile?.category ?? '—'} />
        <InfoTile
          label="Коробка"
          value={
            profile?.transmission ? TRANSMISSION_LABELS[profile.transmission] : '—'
          }
        />
        <InfoTile label="Інструктор" value={instructorName} />
        <InfoTile
          label="Автомобіль"
          value={
            practiceCar
              ? `${practiceCar.plateNumber} · ${practiceCar.category}`
              : 'Не призначено'
          }
        />
      </div>

      <Card size="small">
        <CourseProgressPanel
          compact
          courseName={courseName}
          progress={progress}
          isLoading={Boolean(groupId) && courseLoading && !theory?.course}
          isError={Boolean(courseId) && progressError && !theory?.progress && !theoryDone}
          emptyText={
            theoryDone
              ? 'Теоретичний курс завершено'
              : hasGroup
                ? 'Теоретичний курс ще не доступний для вашої групи'
                : 'Прогрес з’явиться після призначення до групи з курсом'
          }
          extra={
            canOpenCourse ? (
              <Link to="/student/theory">
                <Button type="link" size="small" style={{ paddingInline: 0 }}>
                  Відкрити курс
                </Button>
              </Link>
            ) : theoryDone ? (
              <Text type="secondary" style={{ fontSize: 13 }}>
                Теорію складено · зараз практика
              </Text>
            ) : null
          }
        />
      </Card>
    </Flex>
  );
};

const InfoTile = ({ label, value }: { label: string; value: ReactNode }) => (
  <Card size="small" styles={{ body: { padding: '10px 12px' } }}>
    <Flex vertical gap={2}>
      <Text type="secondary" style={{ fontSize: 12 }}>
        {label}
      </Text>
      <Text strong style={{ fontSize: 14 }}>
        {value}
      </Text>
    </Flex>
  </Card>
);
