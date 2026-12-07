import { Card, Flex, Progress, Typography } from 'antd';
import { formatPracticeHours, practiceProgressPercent } from '@/modules/practice/utils/practiceRules';

const { Text } = Typography;

interface PracticeProgressCardProps {
  completedMinutes: number;
  scheduledMinutes: number;
  cancelled: number;
  noShows: number;
}

export const PracticeProgressCard = ({
  completedMinutes,
  scheduledMinutes,
  cancelled,
  noShows,
}: PracticeProgressCardProps) => {
  const percent = practiceProgressPercent(completedMinutes);

  return (
    <Card size="small">
      <Flex vertical gap={8}>
        <Flex align="center" justify="space-between" gap={12} wrap>
          <Text strong>
            Виконано: {formatPracticeHours(completedMinutes)} / 40 год
          </Text>
          <Flex gap={16} wrap>
            <Text type="secondary">Заплановано: {formatPracticeHours(scheduledMinutes)} год</Text>
            <Text type="secondary">Скасовано: {cancelled}</Text>
            <Text type="secondary">Неявки: {noShows}</Text>
          </Flex>
        </Flex>
        <Flex align="center" gap={12}>
          <Progress
            percent={percent}
            showInfo={false}
            size="small"
            style={{ flex: 1, margin: 0 }}
          />
          <Text type="secondary" style={{ minWidth: 40, textAlign: 'right' }}>
            {percent}%
          </Text>
        </Flex>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Норма — рівно 40 годин
        </Text>
      </Flex>
    </Card>
  );
};
