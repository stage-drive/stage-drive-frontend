import { Tabs } from 'antd';
import { InviteMemberPage } from '@/modules/invitations/pages/InviteMemberPage';
import { MembersPage } from '@/modules/users/pages/MembersPage';

export const AdminUsersPage = () => (
  <Tabs
    items={[
      { key: 'members', label: 'Учасники', children: <MembersPage /> },
      { key: 'invites', label: 'Запрошення', children: <InviteMemberPage /> },
    ]}
  />
);
