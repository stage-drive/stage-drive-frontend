import type {
  AttemptStatus,
  QuestionType,
  TestResult,
  TestStatus,
} from '@/store/api/endpoints/testsApi';
import {
  PUBLICATION_STATUS_COLORS,
  PUBLICATION_STATUS_LABELS,
  STATUS_COLOR,
} from '@/shared/constants/statusTags';

export const TEST_STATUS_LABELS: Record<TestStatus, string> = {
  DRAFT: PUBLICATION_STATUS_LABELS.DRAFT,
  PUBLISHED: PUBLICATION_STATUS_LABELS.PUBLISHED,
  ARCHIVED: 'Архів',
};

export const TEST_STATUS_COLORS: Record<TestStatus, string> = {
  DRAFT: PUBLICATION_STATUS_COLORS.DRAFT,
  PUBLISHED: PUBLICATION_STATUS_COLORS.PUBLISHED,
  ARCHIVED: STATUS_COLOR.archived,
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  SINGLE_CHOICE: 'Одна відповідь',
  MULTIPLE_CHOICE: 'Кілька відповідей',
  TRUE_FALSE: 'Так / Ні',
};

export const ATTEMPT_STATUS_LABELS: Record<AttemptStatus, string> = {
  IN_PROGRESS: 'В процесі',
  COMPLETED: 'Завершено',
  EXPIRED: 'Час вичерпано',
};

export const ATTEMPT_STATUS_COLORS: Record<AttemptStatus, string> = {
  IN_PROGRESS: STATUS_COLOR.active,
  COMPLETED: STATUS_COLOR.completed,
  EXPIRED: STATUS_COLOR.warning,
};

export const TEST_RESULT_LABELS: Record<TestResult, string> = {
  PASSED: 'Складено',
  FAILED: 'Не складено',
};

export const TEST_RESULT_COLORS: Record<TestResult, string> = {
  PASSED: STATUS_COLOR.success,
  FAILED: STATUS_COLOR.warning,
};

export const DEFAULT_MAX_ATTEMPTS = 3;
export const DEFAULT_PASSING_SCORE = 60;
