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
    <Card>
      <Flex vertical gap={12}>
        <Text>
          Виконано: {formatPracticeHours(completedMinutes)} / 40 годин. Норма — рівно 40 годин, не
          менше і не більше.
        </Text>
        <Progress percent={percent} showInfo={false} />
        <Text>Прогрес: {percent}%</Text>
        <Flex gap={24} wrap>
          <Text type="secondary">Заплановано: {formatPracticeHours(scheduledMinutes)} год</Text>
          <Text type="secondary">Скасовано: {cancelled}</Text>
          <Text type="secondary">Неявки: {noShows}</Text>
        </Flex>
      </Flex>
    </Card>
  );
};
