import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Dropdown, Flex, Input, Select, Table, Tag } from 'antd';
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

export const MembersPage = () => {
  const navigate = useNavigate();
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

      <Table
        rowKey="id"
        rowSelection={rowSelection}
        loading={isLoading || isFetching}
        dataSource={data?.users ?? []}
        pagination={{
          current: page,
          pageSize: DEFAULT_TABLE_PAGE_SIZE,
          total: data?.pagination.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        columns={[
          {
            title: 'ПІБ',
            key: 'name',
            render: (_, row) => `${row.lastName} ${row.firstName}`,
          },
          { title: 'Email', dataIndex: 'email' },
          {
            title: 'Роль',
            dataIndex: 'role',
            render: (value: UserRole) => USER_ROLE_LABELS[value] ?? value,
          },
          {
            title: 'Статус',
            key: 'status',
            render: (_: unknown, row: OrganizationMember) => {
              const status = getMemberStatusDisplay(row);
              return <Tag color={status.color}>{status.label}</Tag>;
            },
          },
          {
            title: 'Телефон',
            dataIndex: 'phone',
            render: (value: string | null | undefined) => value || '—',
          },
          {
            title: 'Дії',
            key: 'actions',
            width: 80,
            render: (_, row) => (
              <Flex justify="end">
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [
                      {
                        key: 'open',
                        icon: <EyeOutlined />,
                        label: 'Переглянути',
                      },
                    ],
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
              </Flex>
            ),
          },
        ]}
      />
    </Flex>
  );
};
