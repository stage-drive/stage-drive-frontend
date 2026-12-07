import type { ReactNode } from 'react';
import { Flex, Grid, Typography, theme } from 'antd';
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
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const isLight = mode === 'light';

  return (
    <Flex
      align={isMobile ? 'stretch' : 'center'}
      justify="space-between"
      gap={isMobile ? 12 : 16}
      vertical={isMobile}
      style={{
        padding: isMobile ? '14px 16px' : '20px 24px',
        borderRadius: 16,
        border: `1px solid ${isLight ? '#D0D5DD' : '#3D5A86'}`,
        borderLeft: `4px solid ${token.colorPrimary}`,
        background: isLight
          ? 'linear-gradient(135deg, #ffffff 0%, #eef3ff 100%)'
          : 'linear-gradient(135deg, #03102B 0%, #1C2840 100%)',
        boxShadow: isLight
          ? '0 4px 14px rgba(3, 16, 43, 0.08)'
          : '0 6px 18px rgba(0, 0, 0, 0.35)',
        width: '100%',
        minWidth: 0,
      }}
    >
      <Flex align="center" gap={isMobile ? 12 : 16} style={{ minWidth: 0, flex: 1 }}>
        <OrganizationLogo
          logoUrl={logoUrl}
          name={organizationName}
          size={isMobile ? 44 : 56}
        />
        <Flex vertical gap={4} style={{ minWidth: 0, flex: 1 }}>
          <Title
            level={isMobile ? 4 : 3}
            style={{
              margin: 0,
              wordBreak: 'normal',
              overflowWrap: 'break-word',
              lineHeight: 1.3,
            }}
          >
            {title}
          </Title>
          {subtitle ? (
            <Text
              type="secondary"
              style={{
                wordBreak: 'normal',
                overflowWrap: 'break-word',
              }}
            >
              {subtitle}
            </Text>
          ) : null}
        </Flex>
      </Flex>
      {extra ? <div style={{ flex: 'none', alignSelf: isMobile ? 'stretch' : undefined }}>{extra}</div> : null}
    </Flex>
  );
};
