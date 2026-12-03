import { Flex, Typography, theme } from 'antd';

const { Text } = Typography;

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

interface DashboardDonutChartProps {
  items: DonutSlice[];
  centerLabel?: string;
  size?: number;
}

const toSlices = (items: DonutSlice[]) => {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  if (total <= 0) {
    return { total: 0, arcs: [] as Array<DonutSlice & { start: number; end: number }> };
  }

  let angle = -Math.PI / 2;
  const arcs = items
    .filter((item) => item.value > 0)
    .map((item) => {
      const sweep = (item.value / total) * Math.PI * 2;
      const start = angle;
      const end = angle + sweep;
      angle = end;
      return { ...item, start, end };
    });

  return { total, arcs };
};

const polar = (cx: number, cy: number, radius: number, angle: number) => ({
  x: cx + radius * Math.cos(angle),
  y: cy + radius * Math.sin(angle),
});

const arcPath = (
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  start: number,
  end: number,
) => {
  const large = end - start > Math.PI ? 1 : 0;
  const outerStart = polar(cx, cy, outer, start);
  const outerEnd = polar(cx, cy, outer, end);
  const innerEnd = polar(cx, cy, inner, end);
  const innerStart = polar(cx, cy, inner, start);

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outer} ${outer} 0 ${large} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${inner} ${inner} 0 ${large} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
};

export const DashboardDonutChart = ({
  items,
  centerLabel = 'Всього',
  size = 180,
}: DashboardDonutChartProps) => {
  const { token } = theme.useToken();
  const { total, arcs } = toSlices(items);
  const cx = size / 2;
  const cy = size / 2;
  const outer = size * 0.42;
  const inner = size * 0.26;

  return (
    <Flex align="center" gap={20} wrap>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img">
        {total === 0 ? (
          <circle
            cx={cx}
            cy={cy}
            r={(outer + inner) / 2}
            fill="none"
            stroke={token.colorBorder}
            strokeWidth={outer - inner}
          />
        ) : (
          arcs.map((arc) => (
            <path
              key={arc.label}
              d={arcPath(cx, cy, outer, inner, arc.start, arc.end)}
              fill={arc.color}
              stroke={token.colorBgContainer}
              strokeWidth={3}
            />
          ))
        )}
        <circle
          cx={cx}
          cy={cy}
          r={inner - 1}
          fill={token.colorBgContainer}
          stroke={token.colorBorder}
          strokeWidth={1}
        />
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          style={{ fill: token.colorTextSecondary, fontSize: 12 }}
        >
          {centerLabel}
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          style={{ fill: token.colorText, fontSize: 22, fontWeight: 700 }}
        >
          {total}
        </text>
      </svg>

      <Flex vertical gap={10} style={{ minWidth: 140, flex: 1 }}>
        {items.map((item) => {
          const percent = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <Flex key={item.label} justify="space-between" align="center" gap={12}>
              <Flex align="center" gap={8}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: item.color,
                    flex: 'none',
                  }}
                />
                <Text>{item.label}</Text>
              </Flex>
              <Text strong>
                {item.value}
                <Text type="secondary" style={{ marginLeft: 6, fontSize: 12 }}>
                  {percent}%
                </Text>
              </Text>
            </Flex>
          );
        })}
      </Flex>
    </Flex>
  );
};
