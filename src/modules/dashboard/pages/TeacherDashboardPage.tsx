import { Alert, Button, Flex, Row, Typography } from 'antd';
import { BookOutlined, CalendarOutlined, TeamOutlined } from '@ant-design/icons';
import { DashboardBarChart } from '@/modules/dashboard/components/DashboardBarChart';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardRecord, DashboardRecordList } from '@/modules/dashboard/components/DashboardRecord';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { GroupStatusTag } from '@/modules/dashboard/components/GroupStatusTag';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { useGetTeacherDashboardQuery } from '@/store/api/endpoints/dashboardApi';

const { Text } = Typography;

export const TeacherDashboardPage = () => {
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

  return (
    <Flex vertical gap={24}>
      <DashboardHero
        title={`Доброго дня, ${data.teacher.firstName}!`}
        subtitle={`Автошкола ${data.organization.name}`}
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
      />

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} sm={12} lg={8}>
          <StatsCard
            title="Мої групи"
            value={data.stats.groupsTotal}
            icon={<BookOutlined />}
            color="#0052FF"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={12} lg={8}>
          <StatsCard
            title="Студенти"
            value={data.stats.studentsTotal}
            icon={<TeamOutlined />}
            color="#13C2C2"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={12} lg={8}>
          <StatsCard
            title="Найближчі заняття"
            value={data.stats.upcomingLessonsTotal}
            icon={<CalendarOutlined />}
            color="#FAAD14"
          />
        </DashboardCol>
      </Row>

      <DashboardWidget title="Огляд навантаження">
        <DashboardBarChart
          height={160}
          items={[
            { label: 'Групи', value: data.stats.groupsTotal, color: '#0052FF' },
            { label: 'Студенти', value: data.stats.studentsTotal, color: '#13C2C2' },
            { label: 'Заняття', value: data.stats.upcomingLessonsTotal, color: '#FAAD14' },
          ]}
        />
      </DashboardWidget>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} lg={12}>
          <DashboardWidget title="Мої заняття">
            <DashboardRecordList
              items={data.upcomingLessons}
              rowKey={(lesson) => lesson.id}
              emptyText="Найближчих занять немає"
              renderItem={(lesson, divided) => (
                <DashboardRecord
                  divided={divided}
                  icon={<CalendarOutlined />}
                  iconColor="#0052FF"
                  title={lesson.groupName}
                  description={lesson.topic}
                  extra={
                    <Text type="secondary">
                      {formatLessonTime(lesson.scheduledAt, data.organization.timezone)}
                    </Text>
                  }
                />
              )}
            />
          </DashboardWidget>
        </DashboardCol>
        <DashboardCol xs={24} lg={12}>
          <DashboardWidget title="Мої групи">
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
                />
              )}
            />
          </DashboardWidget>
        </DashboardCol>
      </Row>
    </Flex>
  );
};
