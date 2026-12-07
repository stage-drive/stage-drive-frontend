import { useMemo } from 'react';
import { Alert, Button, Flex, Row, Typography } from 'antd';
import {
  BookOutlined,
  CarOutlined,
  ReadOutlined,
  SolutionOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardDonutChart } from '@/modules/dashboard/components/DashboardDonutChart';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { useGetCarsQuery } from '@/store/api/endpoints/carsApi';
import { useGetCoursesQuery } from '@/store/api/endpoints/coursesApi';
import { useGetAdminDashboardQuery } from '@/store/api/endpoints/dashboardApi';
import { useGetGroupsQuery } from '@/store/api/endpoints/groupsApi';

const { Text } = Typography;

export const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetAdminDashboardQuery();
  const { data: groupsData } = useGetGroupsQuery(undefined, { skip: !data });
  const { data: carsData } = useGetCarsQuery({ limit: 100 }, { skip: !data });
  const { data: coursesData } = useGetCoursesQuery(undefined, { skip: !data });

  const ops = useMemo(() => {
    const groups = groupsData?.groups ?? [];
    const cars = carsData?.cars ?? [];
    const courses = coursesData?.courses ?? [];
    return {
      activeGroups: groups.filter((group) => group.status === 'ACTIVE').length,
      availableCars: cars.filter((car) => car.status === 'AVAILABLE').length,
      publishedCourses: courses.filter((course) => course.publicationStatus === 'PUBLISHED').length,
      draftCourses: courses.filter(
        (course) => course.publicationStatus === 'DRAFT' && course.status !== 'ARCHIVED',
      ).length,
    };
  }, [carsData?.cars, coursesData?.courses, groupsData?.groups]);

  if (isLoading) return <DashboardPageSkeleton cards={3} />;

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити дані автошколи"
        action={
          <Button type="link" size="small" onClick={() => void refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  const primaryTo =
    data.invitations.pending > 0
      ? '/admin/users'
      : ops.draftCourses > 0
        ? '/admin/theory'
        : '/admin/students';
  const primaryLabel =
    data.invitations.pending > 0
      ? 'Запрошення'
      : ops.draftCourses > 0
        ? 'Чернетки курсів'
        : 'Студенти';

  return (
    <Flex vertical gap={16}>
      <DashboardHero
        title={data.organization.name}
        subtitle="Операційний огляд автошколи"
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
        extra={
          <Button type="primary" block onClick={() => navigate(primaryTo)}>
            {primaryLabel}
          </Button>
        }
      />

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} sm={12} lg={6}>
          <StatsCard
            title="Студенти"
            value={data.users.byRole.STUDENT}
            icon={<TeamOutlined />}
            color="#13C2C2"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={12} lg={6}>
          <StatsCard
            title="Викладачі"
            value={data.users.byRole.TEACHER}
            icon={<SolutionOutlined />}
            color="#52C41A"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={12} lg={6}>
          <StatsCard
            title="Інструктори"
            value={data.users.byRole.INSTRUCTOR}
            icon={<CarOutlined />}
            color="#FAAD14"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={12} lg={6}>
          <StatsCard
            title="Активні групи"
            value={ops.activeGroups}
            icon={<BookOutlined />}
            color="#0052FF"
          />
        </DashboardCol>
      </Row>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Авто вільні"
            value={ops.availableCars}
            icon={<CarOutlined />}
            color="#13C2C2"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Курси опубліковані"
            value={ops.publishedCourses}
            icon={<ReadOutlined />}
            color="#52C41A"
          />
        </DashboardCol>
        <DashboardCol xs={24} sm={8}>
          <StatsCard
            title="Запрошення очікують"
            value={data.invitations.pending}
            icon={<UserAddOutlined />}
            color="#FAAD14"
          />
        </DashboardCol>
      </Row>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} lg={14}>
          <DashboardWidget title="Статус учасників">
            <DashboardDonutChart
              centerLabel="Всього"
              items={[
                { label: 'Активні', value: data.users.byStatus.ACTIVE, color: '#52C41A' },
                { label: 'Запрошені', value: data.users.byStatus.INVITED, color: '#0052FF' },
                { label: 'Заблоковані', value: data.users.byStatus.BLOCKED, color: '#f52629' },
                { label: 'Архівні', value: data.users.byStatus.ARCHIVED, color: '#8c8c8c' },
              ]}
            />
          </DashboardWidget>
        </DashboardCol>
        <DashboardCol xs={24} lg={10}>
          <DashboardWidget title="Увага">
            <Flex vertical gap={12}>
              <Flex vertical gap={4}>
                <Text strong>Запрошення</Text>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Очікують: {data.invitations.pending} · прострочені:{' '}
                  {data.invitations.expired}
                </Text>
              </Flex>
              <Flex vertical gap={4}>
                <Text strong>Курси</Text>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Чернеток: {ops.draftCourses} · опубліковано: {ops.publishedCourses}
                </Text>
              </Flex>
              <Button
                type="primary"
                block
                onClick={() =>
                  navigate(data.invitations.pending > 0 ? '/admin/users' : '/admin/groups')
                }
              >
                {data.invitations.pending > 0 ? 'Розглянути запрошення' : 'Керувати групами'}
              </Button>
              <Button block onClick={() => navigate('/admin/schedule')}>
                Розклад
              </Button>
            </Flex>
          </DashboardWidget>
        </DashboardCol>
      </Row>
    </Flex>
  );
};
