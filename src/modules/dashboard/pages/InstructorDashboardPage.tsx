import { Alert, Button, Flex, Row, Typography } from 'antd';
import { CalendarOutlined, CarOutlined, TeamOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardRecord, DashboardRecordList } from '@/modules/dashboard/components/DashboardRecord';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { useGetInstructorDashboardQuery } from '@/store/api/endpoints/dashboardApi';

const { Text, Title } = Typography;

export const InstructorDashboardPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetInstructorDashboardQuery();

  if (isLoading) return <DashboardPageSkeleton cards={2} />;

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити панель інструктора"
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
  const pendingRequests = data.stats.pendingRequestsTotal ?? 0;

  return (
    <Flex vertical gap={16}>
      <DashboardHero
        title={`Доброго дня, ${data.instructor.firstName}!`}
        subtitle={data.organization.name}
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
        extra={
          <Button type="primary" onClick={() => navigate('/instructor/practice')}>
            {nextLesson ? 'До практики' : 'Практика'}
          </Button>
        }
      />

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Студенти попереду"
            value={data.stats.studentsTotal}
            icon={<TeamOutlined />}
            color="#0052FF"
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
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Запити"
            value={pendingRequests}
            icon={<CarOutlined />}
            color="#13C2C2"
          />
        </DashboardCol>
      </Row>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} lg={16}>
          <DashboardWidget
            title="Практичні заняття"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/instructor/practice')}>
                Усі заняття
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
                  onClick={() => navigate('/instructor/practice')}
                >
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Наступна практика
                  </Text>
                  <Title level={5} style={{ margin: 0 }}>
                    {nextLesson.studentName}
                  </Title>
                  <Text>
                    {formatLessonTime(nextLesson.scheduledAt, data.organization.timezone)}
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
                        icon={<TeamOutlined />}
                        iconColor="#0052FF"
                        title={lesson.studentName}
                        description={formatLessonTime(
                          lesson.scheduledAt,
                          data.organization.timezone,
                        )}
                        onClick={() => navigate('/instructor/practice')}
                      />
                    )}
                  />
                ) : null}
              </Flex>
            ) : (
              <Flex vertical gap={12} align="flex-start">
                <Text type="secondary">Найближчих практичних занять немає.</Text>
                <Button onClick={() => navigate('/instructor/availability')}>
                  Налаштувати доступність
                </Button>
              </Flex>
            )}
          </DashboardWidget>
        </DashboardCol>

        <DashboardCol xs={24} lg={8}>
          <DashboardWidget title="Що далі">
            <Flex vertical gap={10}>
              <Text type="secondary" style={{ fontSize: 13 }}>
                {pendingRequests > 0
                  ? `Є ${pendingRequests} запит(и) на підтвердження.`
                  : 'Нових запитів немає — перевірте графік і доступність.'}
              </Text>
              <Button type="primary" block onClick={() => navigate('/instructor/practice')}>
                Відкрити практику
              </Button>
              <Button block onClick={() => navigate('/instructor/availability')}>
                Доступність
              </Button>
              <Button block onClick={() => navigate('/instructor/schedule')}>
                Графік
              </Button>
            </Flex>
          </DashboardWidget>
        </DashboardCol>
      </Row>
    </Flex>
  );
};
