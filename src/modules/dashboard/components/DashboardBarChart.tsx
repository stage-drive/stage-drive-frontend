import { Flex, Typography, theme } from 'antd';

const { Text } = Typography;

export interface BarItem {
  label: string;
  value: number;
  color: string;
}

interface DashboardBarChartProps {
  items: BarItem[];
  height?: number;
}

export const DashboardBarChart = ({ items, height = 180 }: DashboardBarChartProps) => {
  const { token } = theme.useToken();
  const max = Math.max(...items.map((item) => item.value), 1);
  const barMaxHeight = height - 48;

  return (
    <Flex vertical gap={12}>
      <Flex align="flex-end" gap={12} style={{ height, width: '100%' }}>
        {items.map((item) => {
          const barHeight = Math.max(8, Math.round((item.value / max) * barMaxHeight));
          return (
            <Flex
              key={item.label}
              vertical
              align="center"
              gap={8}
              style={{ flex: 1, minWidth: 0, height: '100%', justifyContent: 'flex-end' }}
            >
              <Text strong style={{ fontSize: 13 }}>
                {item.value}
              </Text>
              <div
                title={`${item.label}: ${item.value}`}
                style={{
                  width: '100%',
                  maxWidth: 56,
                  height: barHeight,
                  borderRadius: '8px 8px 4px 4px',
                  background: item.color,
                  boxShadow: `inset 0 -3px 0 ${item.color}99`,
                  transition: 'height 0.3s ease',
                }}
              />
              <Text
                type="secondary"
                style={{
                  fontSize: 12,
                  textAlign: 'center',
                  lineHeight: 1.2,
                  color: token.colorTextSecondary,
                }}
              >
                {item.label}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    </Flex>
  );
};
