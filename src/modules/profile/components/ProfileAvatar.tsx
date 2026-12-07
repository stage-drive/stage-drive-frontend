import type { FC } from 'react';
import { Button, Card, Flex, Grid, Space, Tag, Typography, Upload, theme } from 'antd';
import type { UploadProps } from 'antd';
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import {
  ACCOUNT_STATUS_COLORS,
  ACCOUNT_STATUS_LABELS,
} from '@/modules/students/constants';
import type { StudentAccountStatus } from '@/store/api/endpoints/studentsApi';
import type { UserRole } from '@/store/api/types';
import { SafeAvatar } from '@/shared/components/SafeAvatar';

const { Text, Title } = Typography;

const ROLE_LABEL: Record<UserRole, string> = {
  OWNER: 'Власник',
  ADMIN: 'Адміністратор',
  TEACHER: 'Викладач',
  INSTRUCTOR: 'Інструктор',
  STUDENT: 'Учень',
};

interface ProfileAvatarProps {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status?: string | null;
  avatarUrl?: string | null;
  isUploading: boolean;
  isDeleting: boolean;
  onUpload: UploadProps['onChange'];
  onDelete: () => void;
}

export const ProfileAvatar: FC<ProfileAvatarProps> = ({
  firstName,
  lastName,
  email,
  role,
  status,
  avatarUrl,
  isUploading,
  isDeleting,
  onUpload,
  onDelete,
}) => {
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const accountKey = status as StudentAccountStatus | null | undefined;
  const accountStatus =
    accountKey && accountKey in ACCOUNT_STATUS_LABELS
      ? {
          color: ACCOUNT_STATUS_COLORS[accountKey],
          label: ACCOUNT_STATUS_LABELS[accountKey],
        }
      : undefined;

  const actions = (
    <Space size={8} wrap style={{ flex: 'none' }}>
      <Upload
        accept="image/*"
        showUploadList={false}
        beforeUpload={() => false}
        onChange={onUpload}
      >
        <Button
          size="small"
          icon={<UploadOutlined />}
          loading={isUploading}
          aria-label="Завантажити фото"
        >
          {isMobile ? 'Фото' : 'Завантажити фото'}
        </Button>
      </Upload>
      {avatarUrl ? (
        <Button
          size="small"
          icon={<DeleteOutlined />}
          danger
          loading={isDeleting}
          onClick={onDelete}
          aria-label="Видалити фото"
        >
          {isMobile ? null : 'Видалити фото'}
        </Button>
      ) : null}
    </Space>
  );

  return (
    <Card
      size="small"
      variant="borderless"
      style={{ background: token.colorFillAlter }}
      styles={{ body: { padding: isMobile ? '10px 12px' : '10px 14px' } }}
    >
      <Flex align={isMobile ? 'flex-start' : 'center'} gap={12} wrap={false}>
        <SafeAvatar
          size={isMobile ? 56 : 64}
          src={avatarUrl}
          name={`${firstName} ${lastName}`}
          style={{ backgroundColor: token.colorPrimary, flex: 'none' }}
        />
        <Flex vertical gap={4} style={{ minWidth: 0, flex: 1 }}>
          <Flex align="flex-start" justify="space-between" gap={8}>
            <Title
              level={5}
              style={{
                margin: 0,
                minWidth: 0,
                flex: 1,
                lineHeight: 1.3,
                wordBreak: 'normal',
                overflowWrap: 'break-word',
              }}
            >
              {firstName} {lastName}
            </Title>
            {!isMobile ? actions : null}
          </Flex>
          <Flex gap={6} wrap align="center">
            <Tag color="blue" style={{ marginInlineEnd: 0 }}>
              {ROLE_LABEL[role] ?? role}
            </Tag>
            {accountStatus ? (
              <Tag color={accountStatus.color} style={{ marginInlineEnd: 0 }}>
                {accountStatus.label}
              </Tag>
            ) : null}
          </Flex>
          <Text type="secondary" ellipsis style={{ maxWidth: '100%' }}>
            {email}
          </Text>
          {isMobile ? <div style={{ marginTop: 4 }}>{actions}</div> : null}
        </Flex>
      </Flex>
    </Card>
  );
};
