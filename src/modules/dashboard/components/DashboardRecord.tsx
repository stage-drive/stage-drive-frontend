import type { ReactNode } from 'react';
import { Empty, Flex, Typography, theme } from 'antd';

const { Text } = Typography;

interface DashboardRecordProps {
  icon: ReactNode;
  iconColor: string;
  title: string;
  description?: string;
  extra?: ReactNode;
  divided?: boolean;
}

export const DashboardRecord = ({
  icon,
  iconColor,
  title,
  description,
  extra,
  divided = false,
}: DashboardRecordProps) => {
  const { token } = theme.useToken();

  return (
    <Flex
      align="center"
      gap={12}
      style={{
        padding: '12px 10px',
        margin: '0 -10px',
        borderRadius: token.borderRadiusLG,
        borderBottom: divided ? `1px solid ${token.colorSplit}` : undefined,
      }}
    >
      <Flex
        align="center"
        justify="center"
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          background: `${iconColor}1a`,
          color: iconColor,
          fontSize: 18,
          flex: 'none',
        }}
      >
        {icon}
      </Flex>
      <Flex vertical gap={2} style={{ flex: 1, minWidth: 0 }}>
        <Text strong ellipsis>
          {title}
        </Text>
        {description ? (
          <Text type="secondary" ellipsis>
            {description}
          </Text>
        ) : null}
      </Flex>
      {extra}
    </Flex>
  );
};

interface DashboardRecordListProps<T> {
  items: T[];
  emptyText: string;
  rowKey: (item: T) => string;
  renderItem: (item: T, divided: boolean) => ReactNode;
}

export const DashboardRecordList = <T,>({
  items,
  emptyText,
  rowKey,
  renderItem,
}: DashboardRecordListProps<T>) => {
  if (items.length === 0) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />;
  }

  return (
    <Flex vertical>
      {items.map((item, index) => (
        <div key={rowKey(item)}>{renderItem(item, index < items.length - 1)}</div>
      ))}
    </Flex>
  );
};
