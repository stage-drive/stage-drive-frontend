import { Alert, Button, Flex, Row, Typography } from 'antd';
import { BookOutlined, CalendarOutlined } from '@ant-design/icons';
import { DashboardBarChart } from '@/modules/dashboard/components/DashboardBarChart';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardDonutChart } from '@/modules/dashboard/components/DashboardDonutChart';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardRecord, DashboardRecordList } from '@/modules/dashboard/components/DashboardRecord';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { GroupStatusTag } from '@/modules/dashboard/components/GroupStatusTag';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { formatLessonTime } from '@/modules/dashboard/components/formatLessonTime';
import { useGetStudentDashboardQuery } from '@/store/api/endpoints/dashboardApi';
import {
  resolveStudentGroupId,
  useGetMyStudentProfileQuery,
} from '@/store/api/endpoints/studentsApi';

const { Text } = Typography;

export const StudentDashboardPage = () => {
  const { data, isLoading, isError, refetch } = useGetStudentDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { data: profileCard } = useGetMyStudentProfileQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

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

  const hasGroup =
    Boolean(resolveStudentGroupId(profileCard?.student)) || data.groups.length > 0;

  return (
    <Flex vertical gap={24}>
      <DashboardHero
        title={`Доброго дня, ${data.student.firstName}!`}
        subtitle={`Вітаємо в автошколі ${data.organization.name}`}
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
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
        <DashboardCol xs={24} sm={12}>
          <StatsCard
            title="Мої групи"
            value={data.stats.groupsTotal}
            icon={<BookOutlined />}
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

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} md={12}>
          <DashboardWidget title="Мій прогрес навчання">
            <DashboardDonutChart
              centerLabel="Заняття"
              size={160}
              items={[
                {
                  label: 'Заплановані',
                  value: data.stats.upcomingLessonsTotal,
                  color: '#FAAD14',
                },
                {
                  label: 'Групи',
                  value: data.stats.groupsTotal,
                  color: '#0052FF',
                },
              ]}
            />
          </DashboardWidget>
        </DashboardCol>
        <DashboardCol xs={24} md={12}>
          <DashboardWidget title="Короткий огляд">
            <DashboardBarChart
              height={160}
              items={[
                { label: 'Групи', value: data.stats.groupsTotal, color: '#0052FF' },
                {
                  label: 'Заняття',
                  value: data.stats.upcomingLessonsTotal,
                  color: '#FAAD14',
                },
              ]}
            />
          </DashboardWidget>
        </DashboardCol>
      </Row>

      <DashboardWidget title="Найближчі заняття">
        <DashboardRecordList
          items={data.upcomingLessons}
          rowKey={(lesson) => lesson.id}
          emptyText="У вас поки немає запланованих занять."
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

      <DashboardWidget title="Мої групи">
        <DashboardRecordList
          items={data.groups}
          rowKey={(group) => group.id}
          emptyText="Вас ще не додано до навчальної групи."
          renderItem={(group, divided) => (
            <DashboardRecord
              divided={divided}
              icon={<BookOutlined />}
              iconColor="#52C41A"
              title={group.name}
              description={`Викладач: ${group.teacherName}`}
              extra={<GroupStatusTag status={group.status} />}
            />
          )}
        />
      </DashboardWidget>
    </Flex>
  );
};
