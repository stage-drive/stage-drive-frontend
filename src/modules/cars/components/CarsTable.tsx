import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  Dropdown,
  Flex,
  Grid,
  List,
  Pagination,
  Table,
  Tag,
  theme,
  Typography,
} from 'antd';
import type { TableColumnsType, TableProps } from 'antd';
import { EditOutlined, EllipsisOutlined, EyeOutlined } from '@ant-design/icons';
import { CAR_STATUS_COLORS, CAR_STATUS_LABELS } from '@/modules/cars/constants';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import { useTableSelection } from '@/shared/hooks/useTableSelection';
import type { CarListItem, CarStatus } from '@/store/api/endpoints/carsApi';

const { Text } = Typography;

const desktopColumns: TableColumnsType<CarListItem> = [
  {
    title: 'Номер',
    dataIndex: 'plateNumber',
    key: 'plateNumber',
    sorter: true,
    ellipsis: true,
  },
  {
    title: 'Категорія',
    dataIndex: 'category',
    key: 'category',
    sorter: true,
    width: 100,
    responsive: ['md'],
  },
  {
    title: 'Коробка передач',
    dataIndex: 'transmission',
    key: 'transmission',
    sorter: true,
    responsive: ['lg'],
    render: (transmission: CarListItem['transmission']) => TRANSMISSION_LABELS[transmission],
  },
  {
    title: 'Статус',
    dataIndex: 'status',
    key: 'status',
    width: 120,
    render: (status: CarStatus) => (
      <Tag color={CAR_STATUS_COLORS[status]}>{CAR_STATUS_LABELS[status]}</Tag>
    ),
  },
  {
    title: 'Інструктор',
    key: 'instructor',
    ellipsis: true,
    responsive: ['lg'],
    render: (_value, car) =>
      car.instructor ? `${car.instructor.lastName} ${car.instructor.firstName}` : '—',
  },
];

interface CarsTableProps {
  cars: CarListItem[];
  loading: boolean;
  page: number;
  pageSize: number;
  total: number;
  cardPathPrefix: string;
  mode?: 'manage' | 'view';
  onChange: TableProps<CarListItem>['onChange'];
  onEdit: (car: CarListItem) => void;
}

export const CarsTable = ({
  cars,
  loading,
  page,
  pageSize,
  total,
  cardPathPrefix,
  mode = 'manage',
  onChange,
  onEdit,
}: CarsTableProps) => {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { rowSelection } = useTableSelection();
  const { token } = theme.useToken();

  const openActions = (car: CarListItem) => (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          { key: 'view', icon: <EyeOutlined />, label: 'Переглянути' },
          ...(mode === 'manage'
            ? [{ key: 'edit', icon: <EditOutlined />, label: 'Редагувати' }]
            : []),
        ],
        onClick: ({ key }) => {
          if (key === 'view') navigate(`${cardPathPrefix}/${car.id}`);
          if (key === 'edit') onEdit(car);
        },
      }}
    >
      <Button
        type="text"
        size="small"
        aria-label={`Дії для ${car.plateNumber}`}
        icon={<EllipsisOutlined />}
      />
    </Dropdown>
  );

  if (isMobile) {
    return (
      <Flex vertical gap={8} style={{ width: '100%', minWidth: 0, marginTop: 16 }}>
        <List
          loading={loading}
          split={false}
          dataSource={cars}
          locale={{ emptyText: 'Автомобілів поки немає' }}
          renderItem={(car) => (
            <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => navigate(`${cardPathPrefix}/${car.id}`)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    navigate(`${cardPathPrefix}/${car.id}`);
                  }
                }}
                style={{
                  width: '100%',
                  minWidth: 0,
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: `1px solid ${token.colorBorderSecondary}`,
                  background: token.colorBgContainer,
                  boxSizing: 'border-box',
                  cursor: 'pointer',
                }}
              >
                <Flex justify="space-between" gap={8} align="flex-start">
                  <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
                    <Text strong>{car.plateNumber}</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {car.category} · {TRANSMISSION_LABELS[car.transmission]}
                    </Text>
                    <Flex gap={6} wrap align="center">
                      <Tag color={CAR_STATUS_COLORS[car.status]} style={{ marginInlineEnd: 0 }}>
                        {CAR_STATUS_LABELS[car.status]}
                      </Tag>
                      {car.instructor ? (
                        <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                          {car.instructor.lastName} {car.instructor.firstName}
                        </Text>
                      ) : null}
                    </Flex>
                  </Flex>
                  <div onClick={(event) => event.stopPropagation()}>{openActions(car)}</div>
                </Flex>
              </div>
            </List.Item>
          )}
        />
        {total > pageSize ? (
          <Flex justify="center">
            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              size="small"
              showSizeChanger={false}
              onChange={(nextPage) =>
                onChange?.(
                  { current: nextPage, pageSize },
                  {},
                  {},
                  { currentDataSource: cars, action: 'paginate' },
                )
              }
            />
          </Flex>
        ) : null}
      </Flex>
    );
  }

  return (
    <Card
      styles={{ body: { padding: 0 } }}
      style={{ marginTop: 24, background: token.colorBgContainer, overflow: 'hidden' }}
    >
      <Table<CarListItem>
        rowKey="id"
        tableLayout="fixed"
        rowSelection={mode === 'manage' ? rowSelection : undefined}
        columns={[
          ...desktopColumns,
          {
            title: 'Дії',
            key: 'actions',
            width: 64,
            render: (_value, car) => <Flex justify="end">{openActions(car)}</Flex>,
          },
        ]}
        dataSource={cars}
        loading={loading}
        onChange={onChange}
        locale={{ emptyText: 'Автомобілів поки немає' }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: false,
        }}
      />
    </Card>
  );
};
