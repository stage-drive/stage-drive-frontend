import type { TheoryLesson } from '@/store/api/endpoints/lessonsApi';

/** Формат слота в розкладі (живе заняття). Самостійний online = матеріали курсу (YouTube), не цей тег. */
export type TheoryLessonFormat = 'OFFLINE' | 'HYBRID';

export const theoryLessonFormat = (
  lesson: Pick<TheoryLesson, 'classroom' | 'onlineLink'>,
): TheoryLessonFormat | null => {
  if (lesson.classroom && lesson.onlineLink) return 'HYBRID';
  if (lesson.classroom) return 'OFFLINE';
  return null;
};

export const THEORY_FORMAT_LABELS: Record<TheoryLessonFormat, string> = {
  OFFLINE: 'Очно',
  HYBRID: 'Очно + стрім',
};

export const THEORY_FORMAT_COLORS: Record<TheoryLessonFormat, string> = {
  OFFLINE: 'blue',
  HYBRID: 'cyan',
};
