import type { ReactNode } from 'react';
import { Card, Flex, Statistic, theme } from 'antd';
import { useThemeMode } from '@/app/ThemeModeProvider';

interface StatsCardProps {
  title: string;
  value: number | string;
  icon?: ReactNode;
  color?: string;
  precision?: number;
  suffix?: string;
}

export const StatsCard = ({ title, value, icon, color, precision, suffix }: StatsCardProps) => {
  const { token } = theme.useToken();
  const { mode } = useThemeMode();
  const accent = color ?? token.colorPrimary;
  const isLight = mode === 'light';

  return (
    <Card
      style={{
        flex: 1,
        overflow: 'hidden',
        borderColor: isLight ? '#D0D5DD' : '#3D5A86',
        background: isLight ? '#ffffff' : '#03102B',
        boxShadow: isLight
          ? '0 4px 12px rgba(3, 16, 43, 0.08)'
          : '0 6px 16px rgba(0, 0, 0, 0.32)',
      }}
      styles={{
        body: {
          padding: 20,
          borderLeft: `4px solid ${accent}`,
        },
      }}
    >
      <Flex align="center" gap={16}>
        {icon ? (
          <Flex
            align="center"
            justify="center"
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              border: `1px solid ${accent}55`,
              background: `${accent}18`,
              color: accent,
              fontSize: 22,
              flex: 'none',
            }}
          >
            {icon}
          </Flex>
        ) : null}
        <Statistic title={title} value={value} precision={precision} suffix={suffix} />
      </Flex>
    </Card>
  );
};
