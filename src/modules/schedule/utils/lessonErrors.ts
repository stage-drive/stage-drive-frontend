import type { LessonConflict, LessonConflictResource } from '@/store/api/endpoints/lessonsApi';

const resourceLabels: Record<LessonConflictResource, string> = {
  TEACHER: 'Викладач',
  INSTRUCTOR: 'Інструктор',
  GROUP: 'Група',
  CAR: 'Автомобіль',
  STUDENT: 'Студент',
  CLASSROOM: 'Аудиторія',
};

export interface LessonActionError {
  title: string;
  conflicts: LessonConflict[];
  detail?: string;
}

export const conflictResourceLabel = (resource: LessonConflictResource) =>
  resourceLabels[resource] ?? resource;

export const formatConflictsDetail = (conflicts: LessonConflict[]) => {
  if (conflicts.length === 0) return undefined;
  const resources = [...new Set(conflicts.map((item) => conflictResourceLabel(item.resource)))];
  return `Зайнято: ${resources.join(', ')}. Змініть час або ресурс і спробуйте знову.`;
};

export const readLessonActionError = (error: unknown, fallback: string): LessonActionError => {
  const data = (
    error as {
      data?: {
        message?: string | string[];
        conflicts?: LessonConflict[];
        conflictingLesson?: {
          id: string;
          scheduledAt?: string;
          topic?: string;
          status?: string;
          group?: { name?: string };
        };
      };
    }
  ).data;
  const conflicts = Array.isArray(data?.conflicts) ? data.conflicts : [];
  if (conflicts.length > 0) {
    return {
      title: 'Неможливо зберегти заняття. Є конфлікт у розкладі.',
      conflicts,
      detail: formatConflictsDetail(conflicts),
    };
  }

  const linked = data?.conflictingLesson;
  if (linked) {
    const when = linked.scheduledAt
      ? new Date(linked.scheduledAt).toLocaleString('uk-UA')
      : null;
    const parts = [
      linked.topic ? `«${linked.topic}»` : null,
      when,
      linked.group?.name ? `група ${linked.group.name}` : null,
    ].filter(Boolean);
    return {
      title:
        (Array.isArray(data?.message) ? data.message.join(', ') : data?.message) ||
        'Цей урок курсу вже прив’язано до іншого заняття групи.',
      conflicts: [],
      detail: parts.length
        ? `Уже стоїть у розкладі: ${parts.join(' · ')}. Оберіть інший урок або скасуйте те заняття.`
        : 'Оберіть інший урок курсу або скасуйте наявне заняття.',
    };
  }

  const fieldErrors = (
    error as {
      data?: { errors?: Array<{ field?: string; message?: string }> };
    }
  ).data?.errors;
  const fromFields = fieldErrors
    ?.map((item) => item.message)
    .filter((item): item is string => Boolean(item));

  const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
  return {
    title: message || fromFields?.[0] || fallback,
    conflicts: [],
    detail: fromFields && fromFields.length > 1 ? fromFields.slice(1).join(' ') : undefined,
  };
};
