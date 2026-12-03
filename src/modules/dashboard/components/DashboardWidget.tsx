import type { ReactNode } from 'react';
import { Card } from 'antd';
import { useThemeMode } from '@/app/ThemeModeProvider';

interface DashboardWidgetProps {
  title: string;
  extra?: ReactNode;
  children: ReactNode;
  loading?: boolean;
}

export const DashboardWidget = ({
  title,
  extra,
  children,
  loading = false,
}: DashboardWidgetProps) => {
  const { mode } = useThemeMode();
  const isLight = mode === 'light';
  const border = isLight ? '#D0D5DD' : '#3D5A86';

  return (
    <Card
      title={title}
      extra={extra}
      loading={loading}
      style={{
        flex: 1,
        width: '100%',
        borderColor: border,
        background: isLight ? '#ffffff' : '#03102B',
        boxShadow: isLight
          ? '0 4px 12px rgba(3, 16, 43, 0.08)'
          : '0 6px 16px rgba(0, 0, 0, 0.32)',
      }}
      styles={{
        header: {
          borderBottom: `1px solid ${border}`,
          minHeight: 52,
          background: isLight ? '#F8F9FB' : '#1C2840',
          fontWeight: 600,
        },
        body: {
          paddingTop: 16,
        },
      }}
    >
      {children}
    </Card>
  );
};
