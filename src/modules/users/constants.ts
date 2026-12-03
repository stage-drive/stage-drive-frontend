import {
  ACCOUNT_STATUS_COLORS,
  ACCOUNT_STATUS_LABELS,
} from '@/modules/students/constants';
import type { OrganizationMember } from '@/store/api/endpoints/usersApi';
import type { UserRole } from '@/store/api/types';
import { STATUS_COLOR } from '@/shared/constants/statusTags';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  OWNER: 'Власник',
  ADMIN: 'Адміністратор',
  TEACHER: 'Викладач',
  INSTRUCTOR: 'Інструктор',
  STUDENT: 'Студент',
};

export const USER_ROLE_COLORS: Record<UserRole, string> = {
  OWNER: 'purple',
  ADMIN: 'magenta',
  TEACHER: 'geekblue',
  INSTRUCTOR: 'cyan',
  STUDENT: STATUS_COLOR.active,
};

/** UI-статус: після cancel бекенд лишає user.status=INVITED, дивимось invitation.status. */
export function getMemberStatusDisplay(
  member: Pick<OrganizationMember, 'status' | 'invitation'>,
): { label: string; color: string } {
  if (member.status === 'INVITED' && member.invitation?.status === 'CANCELLED') {
    return { label: 'Скасовано', color: 'default' };
  }

  if (member.status === 'INVITED' && member.invitation?.status === 'EXPIRED') {
    return { label: 'Термін минув', color: 'orange' };
  }

  return {
    label: ACCOUNT_STATUS_LABELS[member.status] ?? member.status,
    color: ACCOUNT_STATUS_COLORS[member.status],
  };
}
