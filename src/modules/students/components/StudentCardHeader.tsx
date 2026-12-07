import { Flex, Grid, Space, Tag, Typography } from 'antd';
import { formatUkrainianPhone } from '@/shared/utils/ukrainianPhone';
import { SafeAvatar } from '@/shared/components/SafeAvatar';
import type { StudentCard } from '@/store/api/endpoints/studentsApi';
import {
  ACCOUNT_STATUS_COLORS,
  ACCOUNT_STATUS_LABELS,
  TRAINING_STATUS_COLORS,
  TRAINING_STATUS_LABELS,
  TRANSMISSION_LABELS,
} from '@/modules/students/constants';

const { Title, Text } = Typography;

interface StudentCardHeaderProps {
  card: StudentCard;
}

export const StudentCardHeader = ({ card }: StudentCardHeaderProps) => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const trainingStatus = card.student?.trainingStatus;
  const category = card.student?.category;
  const transmission = card.student?.transmission;

  return (
    <Flex align="flex-start" gap={isMobile ? 12 : 16} wrap={false} style={{ width: '100%', minWidth: 0 }}>
      <SafeAvatar
        size={isMobile ? 56 : 72}
        src={card.avatarUrl}
        name={`${card.firstName} ${card.lastName}`}
        style={{ flex: 'none' }}
      />
      <Flex vertical gap={isMobile ? 6 : 8} style={{ minWidth: 0, flex: 1 }}>
        <Title
          level={isMobile ? 4 : 3}
          style={{
            margin: 0,
            wordBreak: 'normal',
            overflowWrap: 'break-word',
            lineHeight: 1.3,
          }}
        >
          {card.lastName} {card.firstName}
        </Title>
        <Space size={[8, 8]} wrap>
          <Text type="secondary">{card.email}</Text>
          {card.phone ? <Text type="secondary">{formatUkrainianPhone(card.phone)}</Text> : null}
        </Space>
        <Space size={[8, 8]} wrap>
          <Tag color={ACCOUNT_STATUS_COLORS[card.status]}>
            Акаунт: {ACCOUNT_STATUS_LABELS[card.status]}
          </Tag>
          {trainingStatus ? (
            <Tag color={TRAINING_STATUS_COLORS[trainingStatus]}>
              Навчання: {TRAINING_STATUS_LABELS[trainingStatus]}
            </Tag>
          ) : (
            <Tag>Навчання: —</Tag>
          )}
          <Tag>
            {category ?? '—'} / {transmission ? TRANSMISSION_LABELS[transmission] : '—'}
          </Tag>
        </Space>
      </Flex>
    </Flex>
  );
};
