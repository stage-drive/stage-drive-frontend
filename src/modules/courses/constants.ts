import type {
  CourseLessonPublicationStatus,
  CourseMaterialType,
  CoursePublicationStatus,
  CourseStatus,
} from '@/store/api/endpoints/coursesApi';
import {
  LIFECYCLE_STATUS_COLORS,
  LIFECYCLE_STATUS_LABELS,
  PUBLICATION_STATUS_COLORS,
  PUBLICATION_STATUS_LABELS,
  STATUS_COLOR,
} from '@/shared/constants/statusTags';

export const MATERIAL_TYPE_LABELS: Record<CourseMaterialType, string> = {
  TEXT: 'Текст',
  LINK: 'Посилання',
  VIDEO: 'Відео',
  FILE: 'Файл',
};

export const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  ACTIVE: LIFECYCLE_STATUS_LABELS.ACTIVE,
  ARCHIVED: LIFECYCLE_STATUS_LABELS.ARCHIVED,
};

export const COURSE_STATUS_COLORS: Record<CourseStatus, string> = {
  ACTIVE: LIFECYCLE_STATUS_COLORS.ACTIVE,
  ARCHIVED: LIFECYCLE_STATUS_COLORS.ARCHIVED,
};

export const COURSE_PUBLICATION_LABELS: Record<CoursePublicationStatus, string> =
  PUBLICATION_STATUS_LABELS;

export const COURSE_PUBLICATION_COLORS: Record<CoursePublicationStatus, string> =
  PUBLICATION_STATUS_COLORS;

export const COURSE_LESSON_PUBLICATION_LABELS: Record<CourseLessonPublicationStatus, string> = {
  ...PUBLICATION_STATUS_LABELS,
  ARCHIVED: LIFECYCLE_STATUS_LABELS.ARCHIVED,
};

export const COURSE_LESSON_PUBLICATION_COLORS: Record<CourseLessonPublicationStatus, string> = {
  ...PUBLICATION_STATUS_COLORS,
  ARCHIVED: LIFECYCLE_STATUS_COLORS.ARCHIVED,
};

export { STATUS_COLOR };
