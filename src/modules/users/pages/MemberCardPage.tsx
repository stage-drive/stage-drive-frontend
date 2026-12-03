import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Card,
  Descriptions,
  Flex,
  Form,
  Input,
  Modal,
  Select,
  Skeleton,
  Tag,
  Typography,
} from 'antd';
import { ACCOUNT_STATUS_LABELS } from '@/modules/students/constants';
import {
  getMemberStatusDisplay,
  USER_ROLE_COLORS,
  USER_ROLE_LABELS,
} from '@/modules/users/constants';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { normalizeUkrainianPhone } from '@/shared/utils/ukrainianPhone';
import {
  useCancelInvitationMutation,
  useResendInvitationMutation,
  useSendInvitationMutation,
  useSendMemberInvitationMutation,
  type MemberRole,
} from '@/store/api/endpoints/invitationsApi';
import {
  useGetOrganizationMemberQuery,
  useUpdateOrganizationMemberMutation,
  useUpdateOrganizationMemberRoleMutation,
  useUpdateOrganizationMemberStatusMutation,
  type MemberAssignableRole,
  type MemberManageStatus,
  type OrganizationMemberStatus,
} from '@/store/api/endpoints/usersApi';
import type { UserRole } from '@/store/api/types';

const MEMBER_INVITE_ROLES: MemberRole[] = ['TEACHER', 'INSTRUCTOR', 'STUDENT'];

const { Title, Text } = Typography;

const STATUS_TRANSITIONS: Record<MemberManageStatus, MemberManageStatus[]> = {
  ACTIVE: ['BLOCKED', 'ARCHIVED'],
  BLOCKED: ['ACTIVE', 'ARCHIVED'],
  ARCHIVED: ['ACTIVE'],
};

export const MemberCardPage = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { message } = App.useApp();
  const { data, isLoading, isError } = useGetOrganizationMemberQuery(id, { skip: !id });
  const [updateMember, { isLoading: isSaving }] = useUpdateOrganizationMemberMutation();
  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateOrganizationMemberStatusMutation();
  const [updateRole, { isLoading: isUpdatingRole }] = useUpdateOrganizationMemberRoleMutation();
  const [cancelInvitation, { isLoading: isCancellingInvite }] = useCancelInvitationMutation();
  const [resendInvitation, { isLoading: isResendingInvite }] = useResendInvitationMutation();
  const [sendMemberInvitation, { isLoading: isReinvitingMember }] =
    useSendMemberInvitationMutation();
  const [sendAdminInvitation, { isLoading: isReinvitingAdmin }] = useSendInvitationMutation();

  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [inviteEmailOpen, setInviteEmailOpen] = useState(false);
  const [editForm] = Form.useForm<{ firstName: string; lastName: string; phone?: string }>();
  const [statusForm] = Form.useForm<{ status: MemberManageStatus }>();
  const [roleForm] = Form.useForm<{ role: MemberAssignableRole }>();
  const [inviteEmailForm] = Form.useForm<{ email: string }>();

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 5 }} />
      </Card>
    );
  }

  if (isError || !data) {
    return (
      <Flex vertical gap={16}>
        <Breadcrumb
          items={[{ title: <Link to="/admin/users">Учасники</Link> }, { title: 'Учасник' }]}
        />
        <Alert type="error" showIcon title="Не вдалося завантажити учасника" />
      </Flex>
    );
  }

  const memberStatus = data.status as OrganizationMemberStatus;
  const isInvited = memberStatus === 'INVITED';
  const invitationId = data.invitation?.id;
  const invitationStatus = data.invitation?.status;
  const isPendingInvite = isInvited && invitationStatus === 'PENDING';
  const canCreateNewInvite =
    isInvited && invitationStatus !== 'PENDING' && invitationStatus !== 'ACCEPTED';
  const canChangeInviteEmail = isPendingInvite || canCreateNewInvite;
  const isSendingInviteEmail =
    isCancellingInvite || isReinvitingMember || isReinvitingAdmin;
  const manageableStatus =
    memberStatus === 'ACTIVE' || memberStatus === 'BLOCKED' || memberStatus === 'ARCHIVED'
      ? memberStatus
      : null;
  const nextStatusOptions = manageableStatus
    ? STATUS_TRANSITIONS[manageableStatus].map((value) => ({
        value,
        label: ACCOUNT_STATUS_LABELS[value],
      }))
    : [];
  const statusDisplay = getMemberStatusDisplay(data);

  const openInviteEmailModal = () => {
    inviteEmailForm.setFieldsValue({ email: data.email });
    setInviteEmailOpen(true);
  };

  const sendInviteToEmail = async (email: string) => {
    const payload = {
      firstName: data.firstName,
      lastName: data.lastName,
      email,
      phone: data.phone ?? null,
    };

    if (data.role === 'ADMIN') {
      await sendAdminInvitation(payload).unwrap();
      return;
    }

    if (MEMBER_INVITE_ROLES.includes(data.role as MemberRole)) {
      await sendMemberInvitation({
        ...payload,
        role: data.role as MemberRole,
      }).unwrap();
      return;
    }

    throw new Error('UNSUPPORTED_INVITE_ROLE');
  };

  return (
    <Flex vertical gap={24}>
      <Breadcrumb
        items={[
          { title: <Link to="/admin/users">Учасники</Link> },
          { title: `${data.lastName} ${data.firstName}` },
        ]}
      />

      <Card>
        <Flex vertical gap={16}>
          <Flex justify="space-between" gap={12} wrap>
            <Flex align="center" gap={8} wrap>
              <Title level={3} style={{ margin: 0 }}>
                {data.lastName} {data.firstName}
              </Title>
              <Tag color={USER_ROLE_COLORS[data.role as UserRole]}>
                {USER_ROLE_LABELS[data.role as UserRole] ?? data.role}
              </Tag>
              <Tag color={statusDisplay.color}>{statusDisplay.label}</Tag>
            </Flex>
            <Flex gap={8} wrap>
              <Button
                onClick={() => {
                  editForm.setFieldsValue({
                    firstName: data.firstName,
                    lastName: data.lastName,
                    phone: data.phone ?? undefined,
                  });
                  setEditOpen(true);
                }}
              >
                Редагувати
              </Button>
              <Button onClick={() => setRoleOpen(true)}>Роль</Button>
              {isInvited ? null : (
                <Button
                  onClick={() => {
                    if (!manageableStatus) return;
                    statusForm.setFieldsValue({
                      status: nextStatusOptions[0]?.value ?? manageableStatus,
                    });
                    setStatusOpen(true);
                  }}
                >
                  Статус
                </Button>
              )}
              {canChangeInviteEmail ? (
                <Button type="primary" onClick={openInviteEmailModal}>
                  {canCreateNewInvite ? 'Запросити знову' : 'Змінити email запрошення'}
                </Button>
              ) : null}
              {isPendingInvite && invitationId ? (
                <>
                  <Button
                    loading={isResendingInvite}
                    onClick={() => {
                      void resendInvitation(invitationId)
                        .unwrap()
                        .then(() => message.success('Запрошення надіслано повторно'))
                        .catch((err: unknown) =>
                          message.error(
                            getApiErrorMessage(err, 'Не вдалося надіслати запрошення'),
                          ),
                        );
                    }}
                  >
                    Надіслати запрошення ще раз
                  </Button>
                  <Button
                    danger
                    loading={isCancellingInvite}
                    onClick={() => {
                      void cancelInvitation(invitationId)
                        .unwrap()
                        .then(() => message.success('Запрошення скасовано'))
                        .catch((err: unknown) =>
                          message.error(
                            getApiErrorMessage(err, 'Не вдалося скасувати запрошення'),
                          ),
                        );
                    }}
                  >
                    Скасувати запрошення
                  </Button>
                </>
              ) : null}
            </Flex>
          </Flex>

          {isInvited ? (
            <Alert
              type={canCreateNewInvite ? 'warning' : 'info'}
              showIcon
              title={
                canCreateNewInvite
                  ? 'Запрошення вже скасовано'
                  : 'Користувач ще не активував акаунт'
              }
              description={
                <Text>
                  {canCreateNewInvite
                    ? 'Запис лишається в списку. Натисніть «Запросити знову» і за потреби виправте email — створиться нове запрошення.'
                    : 'Email запрошеного не редагується в картці. Щоб виправити адресу, натисніть «Змінити email запрошення»: старе скасується, нове піде на правильну пошту.'}
                </Text>
              }
            />
          ) : null}

          <Descriptions bordered size="small" column={1}>
            <Descriptions.Item label="Email">{data.email}</Descriptions.Item>
            <Descriptions.Item label="Телефон">{data.phone || '—'}</Descriptions.Item>
            <Descriptions.Item label="Роль">
              <Tag color={USER_ROLE_COLORS[data.role as UserRole]}>
                {USER_ROLE_LABELS[data.role as UserRole] ?? data.role}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Статус">
              <Tag color={statusDisplay.color}>{statusDisplay.label}</Tag>
            </Descriptions.Item>
          </Descriptions>
        </Flex>
      </Card>

      <Modal
        centered
        title="Редагувати учасника"
        open={editOpen}
        confirmLoading={isSaving}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => setEditOpen(false)}
        onOk={() =>
          void editForm.validateFields().then(async (values) => {
            try {
              await updateMember({
                id: data.id,
                body: {
                  firstName: values.firstName.trim(),
                  lastName: values.lastName.trim(),
                  phone: values.phone ? normalizeUkrainianPhone(values.phone) : null,
                },
              }).unwrap();
              message.success('Учасника збережено');
              setEditOpen(false);
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося зберегти'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={editForm} layout="vertical">
          <Form.Item label="Імʼя" name="firstName" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Прізвище" name="lastName" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Телефон" name="phone">
            <Input />
          </Form.Item>
          {isInvited ? (
            <Alert
              type="info"
              showIcon
              title="Email тут не змінюється"
              description="Для запрошеного використовуйте «Змінити email запрошення»."
              style={{ marginBottom: 8 }}
            />
          ) : null}
        </Form>
      </Modal>

      <Modal
        centered
        title={canCreateNewInvite ? 'Нове запрошення' : 'Змінити email запрошення'}
        open={inviteEmailOpen}
        confirmLoading={isSendingInviteEmail}
        okText="Надіслати"
        cancelText="Скасувати"
        onCancel={() => setInviteEmailOpen(false)}
        onOk={() =>
          void inviteEmailForm.validateFields().then(async (values) => {
            const email = values.email.trim().toLowerCase();
            try {
              if (isPendingInvite && invitationId) {
                await cancelInvitation(invitationId).unwrap();
              }
              await sendInviteToEmail(email);
              message.success('Запрошення надіслано на нову адресу');
              setInviteEmailOpen(false);
            } catch (err: unknown) {
              if (err instanceof Error && err.message === 'UNSUPPORTED_INVITE_ROLE') {
                message.error('Для цієї ролі повторне запрошення недоступне');
                return;
              }
              message.error(getApiErrorMessage(err, 'Не вдалося надіслати запрошення'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={inviteEmailForm} layout="vertical">
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: 'Введіть email' },
              { type: 'email', message: 'Введіть коректний email' },
            ]}
          >
            <Input autoComplete="email" />
          </Form.Item>
          {isPendingInvite ? (
            <Text type="secondary">
              Поточне запрошення буде скасовано, і на цю адресу піде нове.
            </Text>
          ) : null}
        </Form>
      </Modal>

      <Modal
        centered
        title="Змінити статус"
        open={statusOpen}
        confirmLoading={isUpdatingStatus}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => setStatusOpen(false)}
        onOk={() =>
          void statusForm.validateFields().then(async (values) => {
            try {
              await updateStatus({ id: data.id, body: { status: values.status } }).unwrap();
              message.success('Статус змінено');
              setStatusOpen(false);
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося змінити статус'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={statusForm} layout="vertical">
          <Form.Item label="Статус" name="status" rules={[{ required: true }]}>
            <Select options={nextStatusOptions} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        centered
        title="Змінити роль"
        open={roleOpen}
        confirmLoading={isUpdatingRole}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => setRoleOpen(false)}
        onOk={() =>
          void roleForm.validateFields().then(async (values) => {
            try {
              await updateRole({ id: data.id, body: { role: values.role } }).unwrap();
              message.success('Роль змінено');
              setRoleOpen(false);
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося змінити роль'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={roleForm} layout="vertical">
          <Form.Item label="Роль" name="role" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'ADMIN', label: USER_ROLE_LABELS.ADMIN },
                { value: 'TEACHER', label: USER_ROLE_LABELS.TEACHER },
                { value: 'INSTRUCTOR', label: USER_ROLE_LABELS.INSTRUCTOR },
                { value: 'STUDENT', label: USER_ROLE_LABELS.STUDENT },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Flex>
  );
};
