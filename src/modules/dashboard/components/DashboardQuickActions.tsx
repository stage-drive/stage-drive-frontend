import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Flex, Typography } from 'antd';
import { DashboardWidget } from '@/modules/dashboard/components/DashboardWidget';

const { Text } = Typography;

export interface DashboardQuickAction {
  key: string;
  label: string;
  to: string;
  icon?: ReactNode;
}

interface DashboardQuickActionsProps {
  title?: string;
  actions: DashboardQuickAction[];
}

export const DashboardQuickActions = ({
  title = 'Швидкі дії',
  actions,
}: DashboardQuickActionsProps) => {
  const navigate = useNavigate();

  if (!actions.length) return null;

  return (
    <DashboardWidget title={title}>
      <Flex gap={8} wrap>
        {actions.map((action) => (
          <Button
            key={action.key}
            icon={action.icon}
            onClick={() => navigate(action.to)}
          >
            {action.label}
          </Button>
        ))}
      </Flex>
      <Text type="secondary" style={{ display: 'block', marginTop: 12, fontSize: 12 }}>
        Перехід до розділів, з якими ви працюєте найчастіше.
      </Text>
    </DashboardWidget>
  );
};
