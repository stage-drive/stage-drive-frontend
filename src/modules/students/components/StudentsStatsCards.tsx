import { Card, Col, Row, Skeleton, Typography } from 'antd';

const { Text, Title } = Typography;

export interface StudentsStats {
  total: number;
  active: number;
  awaitingAccess: number;
  archived: number;
}

interface StudentsStatsCardsProps {
  stats?: StudentsStats;
  loading?: boolean;
}

const items: Array<{ key: keyof StudentsStats; label: string }> = [
  { key: 'total', label: 'Всього студентів' },
  { key: 'active', label: 'Активні' },
  { key: 'awaitingAccess', label: 'Очікують доступ' },
  { key: 'archived', label: 'Архів' },
];

export const StudentsStatsCards = ({ stats, loading }: StudentsStatsCardsProps) => (
  <Row gutter={[16, 16]}>
    {items.map((item) => (
      <Col key={item.key} xs={12} md={6}>
        <Card size="small">
          {loading || !stats ? (
            <Skeleton active title={false} paragraph={{ rows: 2 }} />
          ) : (
            <>
              <Text type="secondary">{item.label}</Text>
              <Title level={3} style={{ margin: '4px 0 0' }}>
                {stats[item.key]}
              </Title>
            </>
          )}
        </Card>
      </Col>
    ))}
  </Row>
);
