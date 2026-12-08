import { useMemo } from 'react';
import { Alert, Button, Flex, Grid, Row, Tag, Typography } from 'antd';
import {
  CarOutlined,
  DollarOutlined,
  SettingOutlined,
  TeamOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DashboardCol } from '@/modules/dashboard/components/DashboardCol';
import { DashboardDonutChart } from '@/modules/dashboard/components/DashboardDonutChart';
import { DashboardHero } from '@/modules/dashboard/components/DashboardHero';
import { DashboardPageSkeleton } from '@/modules/dashboard/components/DashboardPageSkeleton';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';
import { StatsCard } from '@/modules/dashboard/components/StatsCard';
import { useGetCarsQuery } from '@/store/api/endpoints/carsApi';
import { useGetOwnerDashboardQuery } from '@/store/api/endpoints/dashboardApi';

const { Text } = Typography;

export const OwnerDashboardPage = () => {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { data, isLoading, isError, refetch } = useGetOwnerDashboardQuery();
  const { data: carsData } = useGetCarsQuery({ limit: 100 }, { skip: !data });

  const availableCars = useMemo(
    () => (carsData?.cars ?? []).filter((car) => car.status === 'AVAILABLE').length,
    [carsData?.cars],
  );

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

  const schoolActive = data.organization.status === 'ACTIVE';

  return (
    <Flex vertical gap={16}>
      <DashboardHero
        title={data.organization.name}
        subtitle="Загальний огляд автошколи"
        logoUrl={data.organization.logoUrl}
        organizationName={data.organization.name}
        extra={
          <Flex gap={8} wrap vertical={isMobile} style={isMobile ? { width: '100%' } : undefined}>
            <Tag color={schoolActive ? 'success' : 'error'}>
              {schoolActive ? 'Автошкола активна' : 'Автошколу заблоковано'}
            </Tag>
            <Button type="primary" block={isMobile} onClick={() => navigate('/owner/school-settings')}>
              Налаштування
            </Button>
          </Flex>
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
            icon={<TeamOutlined />}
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
          <DashboardWidget title="Операції">
            <Flex vertical gap={12}>
              <Flex justify="space-between" gap={8}>
                <Text type="secondary">Авто вільні</Text>
                <Text strong>{availableCars}</Text>
              </Flex>
              <Flex justify="space-between" gap={8}>
                <Text type="secondary">Запрошення очікують</Text>
                <Text strong>{data.invitations.pending}</Text>
              </Flex>
              <Flex justify="space-between" gap={8}>
                <Text type="secondary">Прострочені запрошення</Text>
                <Text strong>{data.invitations.expired}</Text>
              </Flex>
              <Button
                type="primary"
                icon={<UserSwitchOutlined />}
                block
                onClick={() => navigate('/owner/admins')}
              >
                Адміністратори
              </Button>
              <Button
                icon={<DollarOutlined />}
                block
                onClick={() => navigate('/owner/payments')}
              >
                Оплати
              </Button>
              <Button
                icon={<SettingOutlined />}
                block
                onClick={() => navigate('/owner/school-settings')}
              >
                Налаштування школи
              </Button>
            </Flex>
          </DashboardWidget>
        </DashboardCol>
      </Row>
    </Flex>
  );
};
