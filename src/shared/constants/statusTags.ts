/**
 * Єдина палітра статусів для Tag по всьому проєкту.
 * DRAFT / Чернетка → orange
 * PUBLISHED / Опубліковано / успіх → green
 * ACTIVE / Активний → blue
 * ARCHIVED / Архів → default
 */
export const STATUS_COLOR = {
  draft: 'orange',
  published: 'green',
  active: 'blue',
  archived: 'default',
  blocked: 'red',
  invited: 'blue',
  planned: 'geekblue',
  completed: 'purple',
  warning: 'orange',
  danger: 'red',
  success: 'green',
} as const;

export type PublicationStatus = 'DRAFT' | 'PUBLISHED';

export const PUBLICATION_STATUS_LABELS: Record<PublicationStatus, string> = {
  DRAFT: 'Чернетка',
  PUBLISHED: 'Опубліковано',
};

export const PUBLICATION_STATUS_COLORS: Record<PublicationStatus, string> = {
  DRAFT: STATUS_COLOR.draft,
  PUBLISHED: STATUS_COLOR.published,
};

export type LifecycleStatus = 'ACTIVE' | 'ARCHIVED';

export const LIFECYCLE_STATUS_LABELS: Record<LifecycleStatus, string> = {
  ACTIVE: 'Активний',
  ARCHIVED: 'Архів',
};

export const LIFECYCLE_STATUS_COLORS: Record<LifecycleStatus, string> = {
  ACTIVE: STATUS_COLOR.active,
  ARCHIVED: STATUS_COLOR.archived,
};
