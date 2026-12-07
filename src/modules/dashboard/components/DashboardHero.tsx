import type { ReactNode } from 'react';
import { Flex, Typography, theme } from 'antd';
import { useThemeMode } from '@/app/ThemeModeProvider';
import { OrganizationLogo } from '@/modules/organization/components/OrganizationLogo';

const { Title, Text } = Typography;

interface DashboardHeroProps {
  title: string;
  subtitle?: string;
  logoUrl?: string | null;
  organizationName?: string;
  extra?: ReactNode;
}

export const DashboardHero = ({
  title,
  subtitle,
  logoUrl,
  organizationName,
  extra,
}: DashboardHeroProps) => {
  const { token } = theme.useToken();
  const { mode } = useThemeMode();
  const isLight = mode === 'light';

  return (
    <Flex
      align="center"
      justify="space-between"
      gap={16}
      wrap
      style={{
        padding: '20px 24px',
        borderRadius: 16,
        border: `1px solid ${isLight ? '#D0D5DD' : '#3D5A86'}`,
        borderLeft: `4px solid ${token.colorPrimary}`,
        background: isLight
          ? 'linear-gradient(135deg, #ffffff 0%, #eef3ff 100%)'
          : 'linear-gradient(135deg, #03102B 0%, #1C2840 100%)',
        boxShadow: isLight
          ? '0 4px 14px rgba(3, 16, 43, 0.08)'
          : '0 6px 18px rgba(0, 0, 0, 0.35)',
      }}
    >
      <Flex align="center" gap={16} style={{ minWidth: 0, flex: 1 }}>
        <OrganizationLogo logoUrl={logoUrl} name={organizationName} size={56} />
        <Flex vertical gap={4} style={{ minWidth: 0 }}>
          <Title level={3} style={{ margin: 0 }} ellipsis>
            {title}
          </Title>
          {subtitle ? (
            <Text type="secondary" ellipsis>
              {subtitle}
            </Text>
          ) : null}
        </Flex>
      </Flex>
      {extra ? <div style={{ flex: 'none' }}>{extra}</div> : null}
    </Flex>
  );
};
