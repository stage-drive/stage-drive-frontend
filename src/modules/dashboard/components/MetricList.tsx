import { Flex, Progress, Typography, theme } from 'antd';

const { Text } = Typography;

interface MetricListItem {
  label: string;
  value: number;
  color?: string;
}

interface MetricListProps {
  items: MetricListItem[];
  total?: number;
}

export const MetricList = ({ items, total }: MetricListProps) => {
  const { token } = theme.useToken();

  return (
    <Flex vertical gap={14}>
      {items.map((item) => {
        const percent = total && total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <Flex key={item.label} vertical gap={6}>
            <Flex justify="space-between" align="center" gap={12}>
              <Text>{item.label}</Text>
              <Flex align="baseline" gap={6}>
                <Text strong>{item.value}</Text>
                {total && total > 0 ? (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {percent}%
                  </Text>
                ) : null}
              </Flex>
            </Flex>
            <Progress
              percent={percent}
              showInfo={false}
              strokeColor={item.color ?? token.colorPrimary}
              trailColor={token.colorFillSecondary}
              size="small"
            />
          </Flex>
        );
      })}
    </Flex>
  );
};
