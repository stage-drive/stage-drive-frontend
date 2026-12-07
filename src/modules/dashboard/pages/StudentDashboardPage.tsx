import { useMemo } from 'react';
import { Alert, Button, Flex, Progress, Row, Tag, Typography } from 'antd';
import {
  CalendarOutlined,
  CarOutlined,
  CheckCircleOutlined,
  RightOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardRecord, DashboardRecordList } from '@/modules/dashboard/components/DashboardRecord';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { GroupStatusTag } from '@/modules/dashboard/components/GroupStatusTag';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { formatPracticeHours } from '@/modules/practice/utils/practiceRules';
import { addDays, todayKey } from '@/modules/schedule/utils/calendarRange';
import { toSchoolDateTimeIso } from '@/modules/schedule/utils/lessonTime';
import { PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/modules/payments/constants';
import { TRAINING_STATUS_COLORS, TRAINING_STATUS_LABELS } from '@/modules/students/constants';
import {
  useGetStudentDashboardQuery,
  type StudentDashboard,
} from '@/store/api/endpoints/dashboardApi';
import { useGetCurrentCourseProgressQuery } from '@/store/api/endpoints/coursesApi';
import {
  useGetMyLessonsQuery,
  useGetPracticeProgressQuery,
} from '@/store/api/endpoints/lessonsApi';
import { useGetMyPaymentsQuery } from '@/store/api/endpoints/paymentsApi';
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

type DashboardGroup = StudentDashboard['groups'][number];
type DashboardLesson = StudentDashboard['upcomingLessons'][number];

export const StudentDashboardPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetStudentDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { data: profileCard } = useGetMyStudentProfileQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const timezone = data?.organization.timezone ?? 'Europe/Kyiv';
  const scheduleRange = useMemo(() => {
    const start = todayKey(timezone);
    return {
      from: toSchoolDateTimeIso(start, '00:00', timezone),
      to: toSchoolDateTimeIso(addDays(start, 62), '00:00', timezone),
      includeCancelled: false,
    };
  }, [timezone]);
  const { data: myLessons } = useGetMyLessonsQuery(scheduleRange, {
    skip: !data,
    refetchOnMountOrArgChange: true,
  });
  const { data: courseProgress } = useGetCurrentCourseProgressQuery(undefined, {
    skip: !data,
  });
  const { data: payments } = useGetMyPaymentsQuery(undefined, {
    skip: !data,
  });

  const profile = profileCard?.student;
  const theory = profileCard?.theory;
  const theoryDone = Boolean(
    profile?.trainingStatus && THEORY_DONE_STATUSES.has(profile.trainingStatus),
  );
  const { data: practiceProgress } = useGetPracticeProgressQuery(undefined, {
    skip: !data || !theoryDone,
  });

  const groups = useMemo<DashboardGroup[]>(() => {
    if (data?.groups.length) return data.groups;
    const groupId = resolveStudentGroupId(profile);
    if (!groupId) return [];
    return [
      {
        id: groupId,
        name: profile?.group?.name ?? 'Навчальна група',
        status: 'ACTIVE',
        teacherName: profile?.instructor
          ? `${profile.instructor.lastName} ${profile.instructor.firstName}`
          : 'Викладача не вказано',
      },
    ];
  }, [data?.groups, profile]);

  const upcomingLessons = useMemo<DashboardLesson[]>(() => {
    if (data?.upcomingLessons.length) return data.upcomingLessons;

    const now = Date.now();
    const groupName = profile?.group?.name ?? 'Моя група';
    const groupId = resolveStudentGroupId(profile) ?? '';

    return (myLessons?.items ?? [])
      .filter((item) => item.status === 'SCHEDULED' && new Date(item.scheduledAt).getTime() >= now)
      .sort(
        (left, right) =>
          new Date(left.scheduledAt).getTime() - new Date(right.scheduledAt).getTime(),
      )
      .slice(0, 5)
      .map((item) => {
        if (item.type === 'THEORY') {
          return {
            id: item.id,
            groupId: item.group.id,
            groupName: item.group.name,
            topic: item.topic,
            scheduledAt: item.scheduledAt,
          };
        }
        return {
          id: item.id,
          groupId,
          groupName,
          topic: `Практика · ${item.instructor.lastName} ${item.instructor.firstName}`,
          scheduledAt: item.scheduledAt,
        };
      });
  }, [data?.upcomingLessons, myLessons?.items, profile]);

  const theoryProgress = useMemo(() => {
    if (courseProgress && courseProgress.totalLessonCount > 0) return courseProgress;
    const fromMe = theory?.progress;
    if (!fromMe || !theory?.course) return null;
    const total = fromMe.totalLessonCount || fromMe.lessons?.length || 0;
    if (theoryDone) {
      return {
        percent: 100,
        completedLessonCount: total || fromMe.completedLessonCount || 0,
        totalLessonCount: total || fromMe.completedLessonCount || 0,
      };
    }
    return {
      percent: fromMe.percent,
      completedLessonCount: fromMe.completedLessonCount,
      totalLessonCount: total,
    };
  }, [courseProgress, theory, theoryDone]);

  if (isLoading) return <DashboardPageSkeleton cards={2} />;

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити панель студента"
        action={
          <Button type="link" size="small" onClick={() => void refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  const hasGroup = groups.length > 0;
  const nextLesson = upcomingLessons[0];
  const moreLessons = upcomingLessons.slice(1);
  const trainingStatus = profile?.trainingStatus;
  const practiceMinutes = practiceProgress?.completedMinutes ?? 0;
  const practicePercent = Math.min(100, Math.round((practiceMinutes / (40 * 60)) * 100));

  const primaryAction = theoryDone
    ? {
        label: nextLesson ? 'До розкладу' : 'Записатися на практику',
        to: nextLesson ? '/student/schedule' : '/student/practice',
        hint: nextLesson
          ? 'Найближче заняття вже в календарі'
          : 'Оберіть вільний слот у інструктора',
      }
    : {
        label: 'Продовжити теорію',
        to: '/student/theory',
        hint: 'Залишились уроки теоретичного курсу',
      };

  return (
    <Flex vertical gap={16}>
      <DashboardHero
        title={`Доброго дня, ${data.student.firstName}!`}
        subtitle={
          trainingStatus
            ? `${data.organization.name} · ${TRAINING_STATUS_LABELS[trainingStatus]}`
            : `Вітаємо в автошколі ${data.organization.name}`
        }
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
        extra={
          <Button type="primary" block onClick={() => navigate(primaryAction.to)}>
            {primaryAction.label}
          </Button>
        }
      />

      {!hasGroup ? (
        <Alert
          type="info"
          showIcon
          title="Вас ще не додано до навчальної групи."
          description="Теоретичний курс і тести закриті, доки вас не додадуть до групи з призначеним курсом."
        />
      ) : null}

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} md={8}>
          <DashboardWidget title="Теорія">
            {theoryProgress && theoryProgress.totalLessonCount > 0 ? (
              <Flex vertical gap={10}>
                <Flex align="center" justify="space-between" gap={8}>
                  <Text strong>{Math.round(theoryProgress.percent)}%</Text>
                  {theoryProgress.percent >= 100 ? (
                    <Tag color="success" icon={<CheckCircleOutlined />}>
                      Складено
                    </Tag>
                  ) : null}
                </Flex>
                <Progress
                  percent={Math.round(theoryProgress.percent)}
                  showInfo={false}
                  status={theoryProgress.percent >= 100 ? 'success' : 'active'}
                />
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {theoryProgress.completedLessonCount}/{theoryProgress.totalLessonCount} уроків
                </Text>
                <Button
                  type="link"
                  size="small"
                  style={{ paddingInline: 0, alignSelf: 'flex-start' }}
                  onClick={() => navigate(theoryDone ? '/student/progress' : '/student/theory')}
                >
                  {theoryDone ? 'Деталі навчання' : 'До курсу'} <RightOutlined />
                </Button>
              </Flex>
            ) : (
              <Text type="secondary">Прогрес теорії поки недоступний.</Text>
            )}
          </DashboardWidget>
        </DashboardCol>

        <DashboardCol xs={24} md={8}>
          <DashboardWidget title="Практика">
            {theoryDone ? (
              <Flex vertical gap={10}>
                <Text strong>
                  {formatPracticeHours(practiceMinutes)} / 40 год
                </Text>
                <Progress percent={practicePercent} showInfo={false} />
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {practicePercent >= 100
                    ? 'Норму виконано'
                    : 'Записуйтесь на слоти з інструктором'}
                </Text>
                <Button
                  type="link"
                  size="small"
                  style={{ paddingInline: 0, alignSelf: 'flex-start' }}
                  onClick={() => navigate('/student/practice')}
                >
                  Практичні заняття <RightOutlined />
                </Button>
              </Flex>
            ) : (
              <Flex vertical gap={8}>
                <Text type="secondary">
                  Відкриється після складання теорії.
                </Text>
                <Tag>Зараз: теорія</Tag>
              </Flex>
            )}
          </DashboardWidget>
        </DashboardCol>

        <DashboardCol xs={24} md={8}>
          <DashboardWidget title="Оплата">
            {payments ? (
              <Flex vertical gap={10}>
                <Tag
                  color={PAYMENT_STATUS_COLORS[payments.status]}
                  style={{ width: 'fit-content', marginInlineEnd: 0 }}
                >
                  {PAYMENT_STATUS_LABELS[payments.status]}
                </Tag>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {payments.totalsPaid.length > 0
                    ? `Сплачено: ${payments.totalsPaid
                        .map((item) => `${item.amount} ${item.currency}`)
                        .join(', ')}`
                    : 'Записів про оплату ще немає'}
                </Text>
                <Button
                  type="link"
                  size="small"
                  icon={<WalletOutlined />}
                  style={{ paddingInline: 0, alignSelf: 'flex-start' }}
                  onClick={() => navigate('/student/payments')}
                >
                  Мої оплати <RightOutlined />
                </Button>
              </Flex>
            ) : (
              <Text type="secondary">Не вдалося завантажити оплати.</Text>
            )}
          </DashboardWidget>
        </DashboardCol>
      </Row>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} lg={14}>
          <DashboardWidget
            title="Розклад"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/student/schedule')}>
                Увесь розклад
              </Button>
            }
          >
            {nextLesson ? (
              <Flex vertical gap={12}>
                <Flex
                  vertical
                  gap={6}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: 'var(--ant-color-primary-bg, #eef3ff)',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate('/student/schedule')}
                >
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Наступне заняття
                  </Text>
                  <Title level={5} style={{ margin: 0 }}>
                    {nextLesson.topic}
                  </Title>
                  <Text>
                    {nextLesson.groupName} ·{' '}
                    {formatLessonTime(nextLesson.scheduledAt, timezone)}
                  </Text>
                </Flex>

                {moreLessons.length > 0 ? (
                  <DashboardRecordList
                    items={moreLessons}
                    rowKey={(lesson) => lesson.id}
                    emptyText=""
                    renderItem={(lesson, divided) => (
                      <DashboardRecord
                        divided={divided}
                        icon={<CalendarOutlined />}
                        iconColor="#0052FF"
                        title={lesson.topic}
                        description={lesson.groupName}
                        extra={
                          <Text type="secondary">
                            {formatLessonTime(lesson.scheduledAt, timezone)}
                          </Text>
                        }
                        onClick={() => navigate('/student/schedule')}
                      />
                    )}
                  />
                ) : null}
              </Flex>
            ) : (
              <Flex vertical gap={12} align="flex-start">
                <Text type="secondary">Запланованих занять поки немає.</Text>
                {theoryDone ? (
                  <Button
                    type="primary"
                    icon={<CarOutlined />}
                    onClick={() => navigate('/student/practice')}
                  >
                    Обрати слот практики
                  </Button>
                ) : (
                  <Button onClick={() => navigate('/student/theory')}>
                    До теоретичного курсу
                  </Button>
                )}
              </Flex>
            )}
          </DashboardWidget>
        </DashboardCol>

        <DashboardCol xs={24} lg={10}>
          <DashboardWidget title="Група та інструктор">
            {groups.length > 0 ? (
              <Flex vertical gap={12}>
                {groups.map((group) => (
                  <Flex key={group.id} vertical gap={6}>
                    <Flex align="center" justify="space-between" gap={8} wrap>
                      <Text strong>{group.name}</Text>
                      <GroupStatusTag status={group.status} />
                    </Flex>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      {group.teacherName}
                    </Text>
                    {profile?.car ? (
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        Авто: {profile.car.plateNumber} · {profile.car.category}
                      </Text>
                    ) : null}
                    {trainingStatus ? (
                      <Tag
                        color={TRAINING_STATUS_COLORS[trainingStatus]}
                        style={{ width: 'fit-content', marginInlineEnd: 0 }}
                      >
                        {TRAINING_STATUS_LABELS[trainingStatus]}
                      </Tag>
                    ) : null}
                  </Flex>
                ))}
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {primaryAction.hint}
                </Text>
              </Flex>
            ) : (
              <Text type="secondary">Вас ще не додано до навчальної групи.</Text>
            )}
          </DashboardWidget>
        </DashboardCol>
      </Row>
    </Flex>
  );
};
