import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Button,
  Dropdown,
  Flex,
  Grid,
  Input,
  List,
  Pagination,
  Select,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { EllipsisOutlined, EyeOutlined } from '@ant-design/icons';
import { ACCOUNT_STATUS_LABELS } from '@/modules/students/constants';
import { getMemberStatusDisplay, USER_ROLE_LABELS } from '@/modules/users/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import {
  useGetOrganizationMembersQuery,
  type OrganizationMember,
  type OrganizationMemberStatus,
} from '@/store/api/endpoints/usersApi';
import type { UserRole } from '@/store/api/types';

const { Text } = Typography;

export const MembersPage = () => {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<UserRole>();
  const [status, setStatus] = useState<OrganizationMemberStatus>();
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, error } = useGetOrganizationMembersQuery({
    search,
    role,
    status,
    page,
    limit: 20,
    sortBy: 'lastName',
    sortOrder: 'asc',
  });

  const members = data?.users ?? [];
  const total = data?.pagination.total ?? 0;

  const openActions = (row: OrganizationMember) => (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [{ key: 'open', icon: <EyeOutlined />, label: 'Переглянути' }],
        onClick: ({ key }) => {
          if (key === 'open') navigate(`/admin/users/${row.id}`);
        },
      }}
    >
      <Button
        type="text"
        icon={<EllipsisOutlined />}
        aria-label={`Дії для ${row.lastName} ${row.firstName}`}
      />
    </Dropdown>
  );

  const desktopColumns: TableColumnsType<OrganizationMember> = [
    {
      title: 'ПІБ',
      key: 'name',
      ellipsis: true,
      render: (_, row) => `${row.lastName} ${row.firstName}`,
    },
    { title: 'Email', dataIndex: 'email', ellipsis: true, responsive: ['md'] },
    {
      title: 'Роль',
      dataIndex: 'role',
      render: (value: UserRole) => USER_ROLE_LABELS[value] ?? value,
    },
    {
      title: 'Статус',
      key: 'status',
      render: (_: unknown, row: OrganizationMember) => {
        const memberStatus = getMemberStatusDisplay(row);
        return <Tag color={memberStatus.color}>{memberStatus.label}</Tag>;
      },
    },
    {
      title: 'Телефон',
      dataIndex: 'phone',
      responsive: ['lg'],
      render: (value: string | null | undefined) => value || '—',
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 80,
      render: (_, row) => <Flex justify="end">{openActions(row)}</Flex>,
    },
  ];

  return (
    <Flex vertical gap={16}>
      {error ? <Alert type="error" showIcon title="Не вдалося завантажити учасників" /> : null}

      <Flex gap={12} wrap>
        <Input.Search
          allowClear
          placeholder="Пошук"
          style={{ maxWidth: 320 }}
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <Select
          allowClear
          placeholder="Роль"
          style={{ minWidth: 160 }}
          value={role}
          onChange={(value) => {
            setRole(value);
            setPage(1);
          }}
          options={(['ADMIN', 'TEACHER', 'INSTRUCTOR', 'STUDENT'] as UserRole[]).map((value) => ({
            value,
            label: USER_ROLE_LABELS[value],
          }))}
        />
        <Select
          allowClear
          placeholder="Статус"
          style={{ minWidth: 160 }}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={(Object.keys(ACCOUNT_STATUS_LABELS) as OrganizationMemberStatus[]).map(
            (value) => ({
              value,
              label: ACCOUNT_STATUS_LABELS[value],
            }),
          )}
        />
      </Flex>

      {isMobile ? (
        <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
          <List
            loading={isLoading || isFetching}
            split={false}
            dataSource={members}
            locale={{ emptyText: 'Учасників не знайдено' }}
            renderItem={(row) => {
              const memberStatus = getMemberStatusDisplay(row);
              return (
                <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                  <div
                    style={{
                      width: '100%',
                      minWidth: 0,
                      padding: '12px 14px',
                      borderRadius: 12,
                      border: `1px solid ${token.colorBorderSecondary}`,
                      background: token.colorBgContainer,
                      boxSizing: 'border-box',
                    }}
                  >
                    <Flex justify="space-between" gap={8} align="flex-start">
                      <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
                        <Text strong style={{ wordBreak: 'break-word' }}>
                          {row.lastName} {row.firstName}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                          {row.email}
                        </Text>
                        <Flex gap={6} wrap align="center">
                          <Tag style={{ marginInlineEnd: 0 }}>
                            {USER_ROLE_LABELS[row.role] ?? row.role}
                          </Tag>
                          <Tag color={memberStatus.color} style={{ marginInlineEnd: 0 }}>
                            {memberStatus.label}
                          </Tag>
                        </Flex>
                        {row.phone ? (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {row.phone}
                          </Text>
                        ) : null}
                      </Flex>
                      {openActions(row)}
                    </Flex>
                  </div>
                </List.Item>
              );
            }}
          />
          {total > DEFAULT_TABLE_PAGE_SIZE ? (
            <Flex justify="center">
              <Pagination
                current={page}
                pageSize={DEFAULT_TABLE_PAGE_SIZE}
                total={total}
                size="small"
                showSizeChanger={false}
                onChange={setPage}
              />
            </Flex>
          ) : null}
        </Flex>
      ) : (
        <Table
          rowKey="id"
          tableLayout="fixed"
          rowSelection={rowSelection}
          loading={isLoading || isFetching}
          dataSource={members}
          pagination={{
            current: page,
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            total,
            onChange: setPage,
            showSizeChanger: false,
          }}
          columns={desktopColumns}
        />
      )}
    </Flex>
  );
};
