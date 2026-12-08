import { useState } from 'react';
import {
  Alert,
  App,
  Button,
  Dropdown,
  Flex,
  Form,
  Grid,
  Input,
  List,
  Modal,
  Pagination,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import { EllipsisOutlined, MailOutlined, PlusOutlined, ReloadOutlined, StopOutlined } from '@ant-design/icons';
import {
  type SendInviteRequest,
  useCancelInvitationMutation,
  useResendInvitationMutation,
  useSendInvitationMutation,
} from '@/store/api/endpoints/invitationsApi';
import {
  useGetOrganizationMembersQuery,
  type OrganizationMember,
  type OrganizationMemberStatus,
} from '@/store/api/endpoints/usersApi';
import {
  ACCOUNT_STATUS_COLORS,
  ACCOUNT_STATUS_LABELS,
} from '@/modules/students/constants';
import { PhoneInput } from '@/shared/components/PhoneInput';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { normalizeUkrainianPhone, validateUkrainianPhone } from '@/shared/utils/ukrainianPhone';

const { Title, Text } = Typography;

const STATUS_LABELS = ACCOUNT_STATUS_LABELS;
const STATUS_COLORS = ACCOUNT_STATUS_COLORS;

export const InviteAdminPage = () => {
  const { message, modal } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [form] = Form.useForm<SendInviteRequest>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const { data, isLoading, isFetching, error, refetch } = useGetOrganizationMembersQuery({
    role: 'ADMIN',
    search: search || undefined,
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
    sortBy: 'lastName',
    sortOrder: 'asc',
  });
  const [invite, { isLoading: isSending }] = useSendInvitationMutation();
  const [cancelInvitation, { isLoading: isCancelling }] = useCancelInvitationMutation();
  const [resendInvitation, { isLoading: isResending }] = useResendInvitationMutation();

  const members = data?.users ?? [];
  const total = data?.pagination.total ?? 0;

  const close = () => {
    form.resetFields();
    setIsModalOpen(false);
  };

  const onFinish = async (values: SendInviteRequest) => {
    try {
      await invite({
        ...values,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phone: normalizeUkrainianPhone(values.phone),
        role: 'ADMIN',
      }).unwrap();
      message.success('Запрошення адміністратору надіслано');
      close();
      void refetch();
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося надіслати запрошення'));
    }
  };

  const onResend = async (invitationId: string) => {
    setResendingId(invitationId);
    try {
      await resendInvitation(invitationId).unwrap();
      message.success('Запрошення надіслано повторно');
      void refetch();
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося надіслати повторно'));
    } finally {
      setResendingId(null);
    }
  };

  const onCancelInvite = async (invitationId: string) => {
    setCancellingId(invitationId);
    try {
      await cancelInvitation(invitationId).unwrap();
      message.success('Запрошення скасовано');
      void refetch();
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося скасувати запрошення'));
    } finally {
      setCancellingId(null);
    }
  };

  const openActions = (row: OrganizationMember) => {
    const invitationId = row.invitation?.id;
    if (row.status !== 'INVITED' || !invitationId) return null;

    return (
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
            if (key === 'resend') {
              modal.confirm({
                title: 'Надіслати запрошення повторно?',
                content: 'Буде створено нове посилання, а попереднє перестане діяти.',
                okText: 'Надіслати',
                cancelText: 'Не надсилати',
                onOk: () => onResend(invitationId),
              });
            }
            if (key === 'cancel') {
              modal.confirm({
                title: 'Скасувати це запрошення?',
                content: 'Посилання з листа більше не можна буде використати.',
                okText: 'Скасувати',
                cancelText: 'Залишити',
                okButtonProps: { danger: true },
                onOk: () => onCancelInvite(invitationId),
              });
            }
          },
        }}
      >
        <Button
          type="text"
          icon={<EllipsisOutlined />}
          aria-label={`Дії для ${row.email}`}
          loading={
            (isResending && resendingId === invitationId) ||
            (isCancelling && cancellingId === invitationId)
          }
        />
      </Dropdown>
    );
  };

  return (
    <Flex vertical gap={16}>
      <Flex
        align={isMobile ? 'stretch' : 'center'}
        justify="space-between"
        gap={12}
        wrap
        vertical={isMobile}
      >
        <Flex vertical gap={4}>
          <Title level={isMobile ? 4 : 3} style={{ margin: 0 }}>
            Адміністратори
          </Title>
          <Text type="secondary">Список адміністраторів автошколи та їх запрошення.</Text>
        </Flex>
        <Flex gap={8} wrap style={isMobile ? { width: '100%' } : undefined}>
          <Button
            aria-label="Оновити список"
            icon={<ReloadOutlined />}
            loading={isFetching}
            onClick={() => void refetch()}
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            style={isMobile ? { flex: 1 } : undefined}
            onClick={() => setIsModalOpen(true)}
          >
            Додати адміністратора
          </Button>
        </Flex>
      </Flex>

      {error ? (
        <Alert type="error" showIcon title="Не вдалося завантажити адміністраторів" />
      ) : null}

      <Input.Search
        allowClear
        placeholder="Пошук за ПІБ або email"
        style={{ maxWidth: isMobile ? '100%' : 360, width: isMobile ? '100%' : undefined }}
        onSearch={(value) => {
          setSearch(value.trim());
          setPage(1);
        }}
      />

      {isMobile ? (
        <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
          <List
            loading={isLoading || isFetching}
            split={false}
            dataSource={members}
            locale={{ emptyText: search ? 'Нічого не знайдено' : 'Адміністраторів поки немає' }}
            renderItem={(row) => (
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
                        <Tag color={STATUS_COLORS[row.status]} style={{ marginInlineEnd: 0 }}>
                          {STATUS_LABELS[row.status] ?? row.status}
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
            )}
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
        <Table<OrganizationMember>
          rowKey="id"
          tableLayout="fixed"
          rowSelection={rowSelection}
          loading={isLoading || isFetching}
          dataSource={members}
          locale={{ emptyText: search ? 'Нічого не знайдено' : 'Адміністраторів поки немає' }}
          pagination={{
            current: page,
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            total,
            onChange: setPage,
            showSizeChanger: false,
          }}
          columns={[
            {
              title: 'ПІБ',
              key: 'name',
              ellipsis: true,
              render: (_, row) => `${row.lastName} ${row.firstName}`,
            },
            { title: 'Email', dataIndex: 'email', ellipsis: true },
            {
              title: 'Телефон',
              dataIndex: 'phone',
              render: (value: string | null | undefined) => value || '—',
            },
            {
              title: 'Статус',
              dataIndex: 'status',
              render: (value: OrganizationMemberStatus) => (
                <Tag color={STATUS_COLORS[value]}>{STATUS_LABELS[value] ?? value}</Tag>
              ),
            },
            {
              title: 'Дії',
              key: 'actions',
              width: 80,
              render: (_, row) => <Flex justify="end">{openActions(row)}</Flex>,
            },
          ]}
        />
      )}

      <Modal
        centered
        title="Додати адміністратора"
        open={isModalOpen}
        onCancel={close}
        footer={null}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={onFinish} autoComplete="off">
          <Form.Item
            label="Ім'я та по батькові"
            name="firstName"
            rules={[{ required: true, whitespace: true, message: "Введіть ім'я" }]}
          >
            <Input autoComplete="given-name" placeholder="Іван Іванович" />
          </Form.Item>
          <Form.Item
            label="Прізвище"
            name="lastName"
            rules={[{ required: true, whitespace: true, message: 'Введіть прізвище' }]}
          >
            <Input autoComplete="family-name" placeholder="Іванов" />
          </Form.Item>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: 'Введіть email' },
              { type: 'email', message: 'Введіть коректний email' },
            ]}
          >
            <Input autoComplete="email" placeholder="admin@example.com" />
          </Form.Item>
          <Form.Item
            label="Номер телефону"
            name="phone"
            rules={[{ validator: validateUkrainianPhone }]}
          >
            <PhoneInput />
          </Form.Item>
          <Flex justify="flex-end" gap={8} wrap>
            <Button onClick={close}>Скасувати</Button>
            <Button type="primary" htmlType="submit" loading={isSending}>
              Надіслати запрошення
            </Button>
          </Flex>
        </Form>
      </Modal>
    </Flex>
  );
};
