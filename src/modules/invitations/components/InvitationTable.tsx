import React, { useEffect, useMemo, useState } from 'react';
import {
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
  Tooltip,
  theme,
  Typography,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { EllipsisOutlined, MailOutlined, StopOutlined } from '@ant-design/icons';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import type { InvitationItem } from '@/store/api/endpoints/invitationsApi';

const { Text } = Typography;

const roleLabels: Record<InvitationItem['role'], string> = {
  OWNER: 'Власник',
  ADMIN: 'Адміністратор',
  TEACHER: 'Викладач',
  INSTRUCTOR: 'Інструктор',
  STUDENT: 'Студент',
};

const statusLabels: Record<InvitationItem['status'], string> = {
  PENDING: 'Очікує активації',
  ACCEPTED: 'Активовано',
  CANCELLED: 'Скасовано',
  EXPIRED: 'Термін минув',
};

const statusColors: Record<InvitationItem['status'], string> = {
  PENDING: '#0052FF',
  ACCEPTED: '#52C41A',
  CANCELLED: 'default',
  EXPIRED: '#f52629',
};

const deliveryLabels: Record<string, string> = {
  QUEUED: 'У черзі',
  SENT: 'Надіслано',
  FAILED: 'Помилка доставки',
};

const deliveryColors: Record<string, string> = {
  QUEUED: '#0052FF',
  SENT: '#52C41A',
  FAILED: '#f52629',
};

const roleOptions = (Object.keys(roleLabels) as InvitationItem['role'][]).map((value) => ({
  value,
  label: roleLabels[value],
}));

const statusOptions = (Object.keys(statusLabels) as InvitationItem['status'][]).map((value) => ({
  value,
  label: statusLabels[value],
}));

const renderEmailDelivery = (invitation: InvitationItem) => {
  const delivery = invitation.emailDelivery;
  if (!delivery) return '—';

  const label = deliveryLabels[delivery.status] || delivery.status;
  const tag = (
    <Tag color={deliveryColors[delivery.status] || 'default'} style={{ marginInlineEnd: 0 }}>
      {label} · {delivery.attempts}
    </Tag>
  );
  return delivery.lastError ? <Tooltip title={delivery.lastError}>{tag}</Tooltip> : tag;
};

const columns: TableColumnsType<InvitationItem> = [
  { title: 'Email', dataIndex: 'email', key: 'email', ellipsis: true },
  {
    title: 'Роль',
    dataIndex: 'role',
    key: 'role',
    responsive: ['sm'],
    render: (role: InvitationItem['role']) => roleLabels[role],
  },
  {
    title: 'Статус',
    dataIndex: 'status',
    key: 'status',
    render: (status: InvitationItem['status']) => (
      <Tag color={statusColors[status]}>{statusLabels[status]}</Tag>
    ),
  },
  {
    title: 'Доставка email',
    key: 'emailDelivery',
    responsive: ['lg'],
    render: (_value, invitation) => renderEmailDelivery(invitation),
  },
  {
    title: 'Дійсне до',
    dataIndex: 'expiresAt',
    key: 'expiresAt',
    responsive: ['md'],
    render: (value: string) => new Date(value).toLocaleDateString('uk-UA'),
  },
];

interface InvitationTableProps {
  invitations: InvitationItem[];
  isLoading: boolean;
  isResending: boolean;
  resendingInvitationId: string | null;
  isCancelling: boolean;
  cancellingInvitationId: string | null;
  onResendInvitation: (invitationId: string) => void;
  onCancelInvitation: (invitationId: string) => void;
}

export const InvitationTable: React.FC<InvitationTableProps> = ({
  invitations,
  isLoading,
  isResending,
  resendingInvitationId,
  isCancelling,
  cancellingInvitationId,
  onResendInvitation,
  onCancelInvitation,
}) => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<InvitationItem['role']>();
  const [status, setStatus] = useState<InvitationItem['status']>();
  const [page, setPage] = useState(1);
  const query = search.trim().toLowerCase();
  const filteredInvitations = useMemo(
    () =>
      invitations.filter((invitation) => {
        if (role && invitation.role !== role) return false;
        if (status && invitation.status !== status) return false;
        if (query && !invitation.email.toLowerCase().includes(query)) return false;
        return true;
      }),
    [invitations, query, role, status],
  );
  const hasFilters = Boolean(query || role || status);

  useEffect(() => {
    setPage(1);
  }, [query, role, status]);

  const pageItems = filteredInvitations.slice(
    (page - 1) * DEFAULT_TABLE_PAGE_SIZE,
    page * DEFAULT_TABLE_PAGE_SIZE,
  );

  const openActions = (invitation: InvitationItem) =>
    invitation.status === 'PENDING' ? (
      <Dropdown
        trigger={['click']}
        menu={{
          items: [
            { key: 'resend', icon: <MailOutlined />, label: 'Надіслати повторно' },
            {
              key: 'cancel',
              icon: <StopOutlined />,
              label: 'Скасувати запрошення',
              danger: true,
            },
          ],
          onClick: ({ key }) => {
            if (key === 'resend') onResendInvitation(invitation.id);
            if (key === 'cancel') onCancelInvitation(invitation.id);
          },
        }}
      >
        <Button
          type="text"
          aria-label={`Дії для ${invitation.email}`}
          icon={<EllipsisOutlined />}
          loading={
            (isResending && resendingInvitationId === invitation.id) ||
            (isCancelling && cancellingInvitationId === invitation.id)
          }
        />
      </Dropdown>
    ) : null;

  const emptyText = hasFilters ? 'Нічого не знайдено' : 'Запрошень поки немає';

  return (
    <>
      <Flex gap={12} wrap style={{ marginTop: 24 }}>
        <Input.Search
          allowClear
          placeholder="Пошук за email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ width: 320, maxWidth: '100%' }}
        />
        <Select
          allowClear
          aria-label="Фільтр за роллю"
          placeholder="Усі ролі"
          value={role}
          options={roleOptions}
          onChange={setRole}
          style={{ width: 200, minWidth: 140 }}
        />
        <Select
          allowClear
          aria-label="Фільтр за статусом"
          placeholder="Усі статуси"
          value={status}
          options={statusOptions}
          onChange={setStatus}
          style={{ width: 220, minWidth: 160 }}
        />
      </Flex>

      {isMobile ? (
        <Flex vertical gap={8} style={{ marginTop: 16, width: '100%', minWidth: 0 }}>
          <List
            loading={isLoading}
            split={false}
            dataSource={pageItems}
            locale={{ emptyText }}
            renderItem={(invitation) => (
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
                        {invitation.email}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {roleLabels[invitation.role]} · до{' '}
                        {new Date(invitation.expiresAt).toLocaleDateString('uk-UA')}
                      </Text>
                      <Flex gap={6} wrap align="center">
                        <Tag color={statusColors[invitation.status]} style={{ marginInlineEnd: 0 }}>
                          {statusLabels[invitation.status]}
                        </Tag>
                        {renderEmailDelivery(invitation)}
                      </Flex>
                    </Flex>
                    <div>{openActions(invitation)}</div>
                  </Flex>
                </div>
              </List.Item>
            )}
          />
          {filteredInvitations.length > DEFAULT_TABLE_PAGE_SIZE ? (
            <Flex justify="center">
              <Pagination
                current={page}
                pageSize={DEFAULT_TABLE_PAGE_SIZE}
                total={filteredInvitations.length}
                size="small"
                showSizeChanger={false}
                onChange={setPage}
              />
            </Flex>
          ) : null}
        </Flex>
      ) : (
        <Table<InvitationItem>
          rowKey="id"
          tableLayout="fixed"
          rowSelection={rowSelection}
          columns={[
            ...columns,
            {
              title: 'Дії',
              key: 'actions',
              width: 80,
              render: (_value, invitation) => (
                <Flex justify="end">{openActions(invitation)}</Flex>
              ),
            },
          ]}
          dataSource={filteredInvitations}
          loading={isLoading}
          locale={{ emptyText }}
          style={{ marginTop: 16 }}
          pagination={{
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            showSizeChanger: false,
          }}
        />
      )}
    </>
  );
};