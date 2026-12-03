import { useGetCourseQuery, type CourseStructure } from '@/store/api/endpoints/coursesApi';

export const findCourseLesson = (course: CourseStructure | undefined, lessonId?: string | null) => {
  if (!course || !lessonId) return null;
  for (const chapter of course.chapters ?? []) {
    const lesson = (chapter.lessons ?? []).find((item) => item.id === lessonId);
    if (lesson) return { chapter, lesson };
  }
  return null;
};

interface LessonNameProps {
  courseId?: string | null;
  lessonId?: string | null;
  courseLessonId?: string | null;
  title?: string | null;
  chapterTitle?: string | null;
  courseName?: string | null;
  /** line — «Урок: назва · тема · курс» на сторінці тесту; title — лише назва в таблиці. */
  variant?: 'line' | 'title';
}

export const LessonName = ({
  courseId,
  lessonId,
  courseLessonId,
  title,
  chapterTitle,
  courseName,
  variant = 'line',
}: LessonNameProps) => {
  const { data: course, isFetching } = useGetCourseQuery(courseId ?? '', {
    skip: !courseId || Boolean(title),
  });
  const match =
    findCourseLesson(course, lessonId) ?? findCourseLesson(course, courseLessonId);
  const lessonTitle = title || match?.lesson.title;
  const topic = chapterTitle || match?.chapter.title;
  const courseLabel = courseName || (title ? undefined : course?.name);

  if (!lessonTitle) return <>{isFetching ? '…' : '—'}</>;
  if (variant === 'title') return <>{lessonTitle}</>;

  return (
    <>
      Урок: {lessonTitle}
      {topic ? ` · ${topic}` : ''}
      {courseLabel ? ` · ${courseLabel}` : ''}
    </>
  );
};
