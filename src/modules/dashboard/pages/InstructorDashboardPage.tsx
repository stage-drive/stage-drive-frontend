import { Alert, Button, Flex, Row } from 'antd';
import { CalendarOutlined, TeamOutlined } from '@ant-design/icons';
import { DashboardBarChart } from '@/modules/dashboard/components/DashboardBarChart';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardRecord, DashboardRecordList } from '@/modules/dashboard/components/DashboardRecord';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { useGetInstructorDashboardQuery } from '@/store/api/endpoints/dashboardApi';

export const InstructorDashboardPage = () => {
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

  return (
    <Flex vertical gap={24}>
      <DashboardHero
        title={`Доброго дня, ${data.instructor.firstName}!`}
        subtitle={data.organization.name}
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
      />

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} sm={12}>
          <StatsCard
            title="Студенти з майбутніми заняттями"
            value={data.stats.studentsTotal}
            icon={<TeamOutlined />}
            color="#0052FF"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={12}>
          <StatsCard
            title="Найближчі заняття"
            value={data.stats.upcomingLessonsTotal}
            icon={<CalendarOutlined />}
            color="#FAAD14"
          />
        </DashboardCol>
      </Row>

      <DashboardWidget title="Огляд практики">
        <DashboardBarChart
          height={160}
          items={[
            { label: 'Студенти', value: data.stats.studentsTotal, color: '#0052FF' },
            { label: 'Заняття', value: data.stats.upcomingLessonsTotal, color: '#FAAD14' },
          ]}
        />
      </DashboardWidget>

      <DashboardWidget title="Найближчі практичні заняття">
        <DashboardRecordList
          items={data.upcomingLessons}
          rowKey={(lesson) => lesson.id}
          emptyText="Найближчих практичних занять немає"
          renderItem={(lesson, divided) => (
            <DashboardRecord
              divided={divided}
              icon={<TeamOutlined />}
              iconColor="#0052FF"
              title={lesson.studentName}
              description={formatLessonTime(lesson.scheduledAt, data.organization.timezone)}
            />
          )}
        />
      </DashboardWidget>
    </Flex>
  );
};
