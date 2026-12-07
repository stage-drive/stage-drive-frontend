import { Alert, Button, Flex, Row, Typography } from 'antd';
import { BookOutlined, CalendarOutlined, TeamOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardRecord, DashboardRecordList } from '@/modules/dashboard/components/DashboardRecord';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { GroupStatusTag } from '@/modules/dashboard/components/GroupStatusTag';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { useGetTeacherDashboardQuery } from '@/store/api/endpoints/dashboardApi';

const { Text, Title } = Typography;

export const TeacherDashboardPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetTeacherDashboardQuery();

  if (isLoading) return <DashboardPageSkeleton cards={3} />;

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити панель викладача"
        action={
          <Button type="link" size="small" onClick={() => void refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  const nextLesson = data.upcomingLessons[0];
  const moreLessons = data.upcomingLessons.slice(1);
  const primaryTo = nextLesson
    ? `/teacher/attendance/${nextLesson.id}`
    : '/teacher/schedule';

  return (
    <Flex vertical gap={16}>
      <DashboardHero
        title={`Доброго дня, ${data.teacher.firstName}!`}
        subtitle={`Автошкола ${data.organization.name}`}
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
        extra={
          <Button type="primary" block onClick={() => navigate(primaryTo)}>
            {nextLesson ? 'До заняття' : 'Розклад'}
          </Button>
        }
      />

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Групи"
            value={data.stats.groupsTotal}
            icon={<BookOutlined />}
            color="#0052FF"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Студенти"
            value={data.stats.studentsTotal}
            icon={<TeamOutlined />}
            color="#13C2C2"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Заняття попереду"
            value={data.stats.upcomingLessonsTotal}
            icon={<CalendarOutlined />}
            color="#FAAD14"
          />
        </DashboardCol>
      </Row>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} lg={14}>
          <DashboardWidget
            title="Розклад"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/teacher/schedule')}>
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
                  onClick={() => navigate(`/teacher/attendance/${nextLesson.id}`)}
                >
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Наступне заняття
                  </Text>
                  <Title level={5} style={{ margin: 0 }}>
                    {nextLesson.topic}
                  </Title>
                  <Text>
                    {nextLesson.groupName} ·{' '}
                    {formatLessonTime(nextLesson.scheduledAt, data.organization.timezone)}
                  </Text>
                  <Button
                    type="primary"
                    size="small"
                    style={{ alignSelf: 'flex-start', marginTop: 4 }}
                    onClick={(event) => {
                      event.stopPropagation();
                      navigate(`/teacher/attendance/${nextLesson.id}`);
                    }}
                  >
                    Відкрити відвідуваність
                  </Button>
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
                            {formatLessonTime(lesson.scheduledAt, data.organization.timezone)}
                          </Text>
                        }
                        onClick={() => navigate(`/teacher/attendance/${lesson.id}`)}
                      />
                    )}
                  />
                ) : null}
              </Flex>
            ) : (
              <Text type="secondary">Найближчих занять немає.</Text>
            )}
          </DashboardWidget>
        </DashboardCol>

        <DashboardCol xs={24} lg={10}>
          <DashboardWidget
            title="Мої групи"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/teacher/my-groups')}>
                Усі групи
              </Button>
            }
          >
            <DashboardRecordList
              items={data.groups}
              rowKey={(group) => group.id}
              emptyText="Груп поки немає"
              renderItem={(group, divided) => (
                <DashboardRecord
                  divided={divided}
                  icon={<BookOutlined />}
                  iconColor="#52C41A"
                  title={group.name}
                  description={`Студентів: ${group.studentsCount}`}
                  extra={<GroupStatusTag status={group.status} />}
                  onClick={() => navigate(`/teacher/my-groups/${group.id}`)}
                />
              )}
            />
          </DashboardWidget>
        </DashboardCol>
      </Row>
    </Flex>
  );
};
