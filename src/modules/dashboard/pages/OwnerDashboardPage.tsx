import { Alert, Button, Flex, Row, Tag } from 'antd';
import { BookOutlined, CarOutlined, TeamOutlined, UserSwitchOutlined } from '@ant-design/icons';
import { DashboardBarChart } from '@/modules/dashboard/components/DashboardBarChart';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardDonutChart } from '@/modules/dashboard/components/DashboardDonutChart';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { useGetOwnerDashboardQuery } from '@/store/api/endpoints/dashboardApi';

export const OwnerDashboardPage = () => {
  const { data, isLoading, isError, refetch } = useGetOwnerDashboardQuery();

  if (isLoading) return <DashboardPageSkeleton cards={4} />;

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

  return (
    <Flex vertical gap={24}>
      <DashboardHero
        title={data.organization.name}
        subtitle="Загальний огляд автошколи"
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
        extra={
          <Tag color={data.organization.status === 'ACTIVE' ? 'success' : 'error'}>
            {data.organization.status === 'ACTIVE' ? 'Автошкола активна' : 'Автошколу заблоковано'}
          </Tag>
        }
      />

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} sm={12} lg={6}>
          <StatsCard
            title="Адміністратори"
            value={data.users.byRole.ADMIN}
            icon={<UserSwitchOutlined />}
            color="#0052FF"
          />
        </DashboardCol>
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
            icon={<BookOutlined />}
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
      </Row>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} lg={14}>
          <DashboardWidget title="Склад команди">
            <DashboardBarChart
              items={[
                { label: 'Адміни', value: data.users.byRole.ADMIN, color: '#0052FF' },
                { label: 'Студенти', value: data.users.byRole.STUDENT, color: '#13C2C2' },
                { label: 'Викладачі', value: data.users.byRole.TEACHER, color: '#52C41A' },
                { label: 'Інструктори', value: data.users.byRole.INSTRUCTOR, color: '#FAAD14' },
              ]}
            />
          </DashboardWidget>
        </DashboardCol>
        <DashboardCol xs={24} lg={10}>
          <DashboardWidget title="Статус користувачів">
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
      </Row>

      <Row gutter={[16, 16]}>
        <DashboardCol xs={24} md={12}>
          <DashboardWidget title="Запрошення">
            <DashboardDonutChart
              centerLabel="Запрошення"
              items={[
                { label: 'Очікують', value: data.invitations.pending, color: '#FAAD14' },
                { label: 'Прострочені', value: data.invitations.expired, color: '#f52629' },
              ]}
            />
          </DashboardWidget>
        </DashboardCol>
        <DashboardCol xs={24} md={12}>
          <DashboardWidget title="Активність школи">
            <DashboardBarChart
              height={160}
              items={[
                { label: 'Активні', value: data.users.byStatus.ACTIVE, color: '#52C41A' },
                { label: 'Запрошені', value: data.users.byStatus.INVITED, color: '#0052FF' },
                { label: 'Очікують', value: data.invitations.pending, color: '#FAAD14' },
                { label: 'Прострочені', value: data.invitations.expired, color: '#f52629' },
              ]}
            />
          </DashboardWidget>
        </DashboardCol>
      </Row>
    </Flex>
  );
};
