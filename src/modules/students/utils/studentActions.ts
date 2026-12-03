import {
  resolveStudentGroupId,
  type StudentCard,
  type TrainingStatus,
} from '@/store/api/endpoints/studentsApi';

const blockedGroupStatuses: TrainingStatus[] = ['ARCHIVED', 'DROPPED', 'GRADUATED'];

// Allowed admin transitions from PATCH /students/{id}/status (OpenAPI).
// THEORY_COMPLETED is system-only; PRACTICE is set via practice-access.
const trainingStatusTransitions: Record<TrainingStatus, TrainingStatus[]> = {
  NEW: ['ACTIVE', 'DROPPED', 'ARCHIVED'],
  ACTIVE: ['DROPPED', 'ARCHIVED'],
  THEORY_COMPLETED: ['DROPPED', 'ARCHIVED'],
  PRACTICE: ['EXAM', 'DROPPED', 'ARCHIVED'],
  EXAM: ['GRADUATED', 'DROPPED', 'ARCHIVED'],
  GRADUATED: ['ARCHIVED'],
  DROPPED: ['ARCHIVED'],
  ARCHIVED: [],
};

export const trainingStatusOptions = (card: StudentCard): TrainingStatus[] => {
  const trainingStatus = card.student?.trainingStatus;
  if (!trainingStatus) return [];
  return trainingStatusTransitions[trainingStatus] ?? [];
};

export const canAssignGroup = (card: StudentCard) => {
  const trainingStatus = card.student?.trainingStatus;
  if (!trainingStatus) {
    return { enabled: false, reason: 'Профіль студента ще не створено' };
  }
  if (blockedGroupStatuses.includes(trainingStatus)) {
    return { enabled: false, reason: 'Студента з цим статусом навчання не можна додати до групи' };
  }
  if (resolveStudentGroupId(card.student)) {
    return { enabled: false, reason: 'Студент уже призначений до навчальної групи' };
  }
  if (card.status !== 'INVITED' && card.status !== 'ACTIVE') {
    return { enabled: false, reason: 'Призначити групу можна лише для запрошеного або активного акаунта' };
  }
  return { enabled: true };
};

export const canGrantPracticeAccess = (card: StudentCard) => {
  const profile = card.student;
  if (!profile) {
    return { enabled: false, reason: 'Профіль студента ще не створено' };
  }
  if (card.status !== 'ACTIVE') {
    return { enabled: false, reason: 'Доступ до практики доступний лише для активного акаунта' };
  }
  if (
    profile.trainingStatus !== 'ACTIVE' &&
    profile.trainingStatus !== 'THEORY_COMPLETED' &&
    profile.trainingStatus !== 'PRACTICE'
  ) {
    return {
      enabled: false,
      reason:
        'Допуск до практики доступний для статусів «Навчається», «Теорію завершено» або «Практика»',
    };
  }
  if (!profile.category || !profile.transmission) {
    return { enabled: false, reason: 'Спочатку вкажіть категорію та коробку передач' };
  }
  return { enabled: true };
};

export const canChangeTrainingStatus = (card: StudentCard) => {
  if (!card.student) {
    return { enabled: false, reason: 'Профіль студента ще не створено' };
  }
  if (card.student.trainingStatus === 'ARCHIVED' || card.status === 'ARCHIVED') {
    return { enabled: false, reason: 'Студента вже архівовано' };
  }
  if (trainingStatusOptions(card).length === 0) {
    return { enabled: false, reason: 'Цей статус можна змінити лише архівацією' };
  }
  return { enabled: true };
};

export const canArchiveStudent = (card: StudentCard) => {
  if (card.status === 'ARCHIVED' || card.student?.trainingStatus === 'ARCHIVED') {
    return { enabled: false, reason: 'Студента вже архівовано' };
  }
  return { enabled: true };
};

export const getApiErrorMessage = (error: unknown, fallback: string) => {
  const apiMessage = (error as { data?: { message?: string | string[] } }).data?.message;
  return Array.isArray(apiMessage) ? apiMessage.join(', ') : apiMessage || fallback;
};
