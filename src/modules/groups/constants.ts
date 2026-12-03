import type { TrainingGroupStatus } from '@/store/api/endpoints/groupsApi';
import { STATUS_COLOR } from '@/shared/constants/statusTags';

export const GROUP_STATUS_LABELS: Record<TrainingGroupStatus, string> = {
  PLANNED: 'Запланована',
  ACTIVE: 'Активна',
  COMPLETED: 'Завершена',
  ARCHIVED: 'Архів',
};

export const GROUP_STATUS_COLORS: Record<TrainingGroupStatus, string> = {
  PLANNED: STATUS_COLOR.planned,
  ACTIVE: STATUS_COLOR.active,
  COMPLETED: STATUS_COLOR.completed,
  ARCHIVED: STATUS_COLOR.archived,
};

/** Allowed transitions for PATCH /groups/{id}/status (incl. ACTIVE → PLANNED) */
export const GROUP_STATUS_TRANSITIONS: Record<TrainingGroupStatus, TrainingGroupStatus[]> = {
  PLANNED: ['ACTIVE', 'ARCHIVED'],
  ACTIVE: ['PLANNED', 'COMPLETED', 'ARCHIVED'],
  COMPLETED: ['ARCHIVED'],
  ARCHIVED: [],
};
