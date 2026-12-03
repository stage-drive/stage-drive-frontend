import { useState } from 'react';
import {
  Alert,
  App,
  Button,
  Dropdown,
  Flex,
  Form,
  Input,
  Modal,
  Table,
  Tag,
  Typography,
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

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Адміністратори
          </Title>
          <Text type="secondary">Список адміністраторів автошколи та їх запрошення.</Text>
        </Flex>
        <Flex gap={8} wrap>
          <Button
            aria-label="Оновити список"
            icon={<ReloadOutlined />}
            loading={isFetching}
            onClick={() => void refetch()}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>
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
        style={{ maxWidth: 360 }}
        onSearch={(value) => {
          setSearch(value.trim());
          setPage(1);
        }}
      />

      <Table<OrganizationMember>
        rowKey="id"
        rowSelection={rowSelection}
        loading={isLoading || isFetching}
        dataSource={data?.users ?? []}
        locale={{ emptyText: search ? 'Нічого не знайдено' : 'Адміністраторів поки немає' }}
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
            render: (_, row) => {
              const invitationId = row.invitation?.id;
              if (row.status !== 'INVITED' || !invitationId) return null;
              return (
                <Flex justify="end">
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
                            content:
                              'Буде створено нове посилання, а попереднє перестане діяти.',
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
                </Flex>
              );
            },
          },
        ]}
      />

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
          <Flex justify="flex-end" gap={8}>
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
