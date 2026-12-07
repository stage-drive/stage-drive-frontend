import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Card,
  Collapse,
  Empty,
  Flex,
  Progress,
  Skeleton,
  Tag,
  Typography,
} from 'antd';
import { MATERIAL_TYPE_LABELS } from '@/modules/courses/constants';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useCompleteCourseLessonMutation,
  useGetCourseContentQuery,
  useGetCurrentCourseProgressQuery,
  useGetCurrentCourseQuery,
  type CourseChapter,
  type CourseLesson,
} from '@/store/api/endpoints/coursesApi';
import {
  resolveStudentGroupId,
  useGetMyStudentProfileQuery,
  type TrainingStatus,
} from '@/store/api/endpoints/studentsApi';
import { useGetStudentDashboardQuery } from '@/store/api/endpoints/dashboardApi';
import { useLazyGetLessonTestQuery } from '@/store/api/endpoints/testsApi';

const { Title, Text, Paragraph } = Typography;

const PROGRESS_LABELS = {
  NOT_STARTED: 'Не розпочато',
  IN_PROGRESS: 'У процесі',
  COMPLETED: 'Завершено',
} as const;

const THEORY_DONE_STATUSES = new Set<TrainingStatus>([
  'THEORY_COMPLETED',
  'PRACTICE',
  'EXAM',
  'GRADUATED',
]);

type LessonProgressStatus = keyof typeof PROGRESS_LABELS;

export const StudentTheoryPage = () => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const {
    data: profile,
    isLoading: profileLoading,
    refetch: refetchProfile,
  } = useGetMyStudentProfileQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: dashboard } = useGetStudentDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const groupId =
    resolveStudentGroupId(profile?.student) ?? dashboard?.groups[0]?.id ?? undefined;
  const theory = profile?.theory;
  const theoryDone = Boolean(
    profile?.student?.trainingStatus &&
      THEORY_DONE_STATUSES.has(profile.student.trainingStatus),
  );
  const {
    data: current,
    isLoading: courseLoading,
    isError,
    error: courseError,
    refetch: refetchCourse,
  } = useGetCurrentCourseQuery(undefined, {
    // PRACTICE+ students: current often 404/hangs — profile is enough.
    skip: !groupId || theoryDone,
    refetchOnMountOrArgChange: true,
  });
  const courseId =
    (current as { id?: string } | undefined)?.id ?? theory?.course?.id ?? '';
  const { data: content } = useGetCourseContentQuery(courseId, {
    skip: !courseId || theoryDone || (isError && !theory?.course?.id),
  });
  const { data: progress } = useGetCurrentCourseProgressQuery(undefined, {
    skip: !courseId || theoryDone || isError,
  });
  const [completeLesson, { isLoading: isCompleting }] = useCompleteCourseLessonMutation();
  const [fetchLessonTest] = useLazyGetLessonTestQuery();
  const courseErrorStatus =
    typeof courseError === 'object' &&
    courseError &&
    'status' in courseError &&
    typeof courseError.status === 'number'
      ? courseError.status
      : null;

  const structure = content ?? (current as typeof content);
  const chapters = ((structure as { chapters?: CourseChapter[] } | undefined)?.chapters ?? [])
    .slice()
    .sort((left, right) => left.position - right.position);

  const orderedLessons = useMemo(
    () =>
      chapters.flatMap((chapter) =>
        (chapter.lessons ?? [])
          .slice()
          .sort((left, right) => left.position - right.position)
          .map((lesson) => ({ chapter, lesson })),
      ),
    [chapters],
  );

  const completedIds = useMemo(
    () =>
      new Set((progress?.lessons ?? []).filter((item) => item.completed).map((item) => item.lessonId)),
    [progress],
  );

  const firstIncompleteIndex = orderedLessons.findIndex(({ lesson }) => {
    if (lesson.test?.status === 'PUBLISHED') return !lesson.test.passed;
    return !completedIds.has(lesson.id);
  });

  const currentLessonTitle =
    firstIncompleteIndex >= 0
      ? orderedLessons[firstIncompleteIndex]?.lesson.title
      : orderedLessons.at(-1)?.lesson.title;

  const statusOf = (lesson: CourseLesson): LessonProgressStatus => {
    if (lesson.test?.passed || completedIds.has(lesson.id)) return 'COMPLETED';
    const index = orderedLessons.findIndex((item) => item.lesson.id === lesson.id);
    if (index === firstIncompleteIndex) return 'IN_PROGRESS';
    return 'NOT_STARTED';
  };

  /** Next lesson opens only after previous lesson test PASSED (or complete if no test). */
  const isLocked = (lessonId: string) => {
    const index = orderedLessons.findIndex((item) => item.lesson.id === lessonId);
    if (index <= 0) return false;
    const previous = orderedLessons[index - 1]?.lesson;
    if (!previous) return false;
    if (previous.test?.status === 'PUBLISHED') return !previous.test.passed;
    return !completedIds.has(previous.id);
  };

  const openTest = async (lesson: CourseLesson) => {
    if (lesson.test?.id) {
      navigate(`/student/theory/lessons/${lesson.id}/test`);
      return;
    }
    try {
      await fetchLessonTest(lesson.id).unwrap();
      navigate(`/student/theory/lessons/${lesson.id}/test`);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Тест для уроку недоступний'));
    }
  };

  if (profileLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (!groupId) {
    return (
      <Flex vertical gap={16}>
        <Title level={3} style={{ margin: 0 }}>
          Теоретичний курс
        </Title>
        <Alert
          type="info"
          showIcon
          title="Вас ще не додано до навчальної групи."
          description="Теоретичний курс і тести відкриються після зарахування в групу з призначеним і опублікованим курсом."
          action={
            <Button type="link" size="small" onClick={() => void refetchProfile()}>
              Оновити
            </Button>
          }
        />
      </Flex>
    );
  }

  // After theory is done, courses/current often 404s or hangs — do not block on it.
  const currentMissing = isError || (!courseLoading && (!current || !courseId));
  if (theoryDone || (currentMissing && theory?.course)) {
    const total =
      theory?.progress?.totalLessonCount ||
      theory?.progress?.lessons?.length ||
      0;
    const completed =
      theoryDone
        ? total || theory?.progress?.completedLessonCount || 0
        : theory?.progress?.completedLessonCount || 0;
    const percent = theoryDone
      ? 100
      : theory?.progress?.percent ??
        (total ? Math.round((completed / total) * 100) : 0);

    return (
      <Flex vertical gap={16}>
        <Title level={3} style={{ margin: 0 }}>
          {theory?.course?.name ?? 'Теоретичний курс'}
        </Title>
        <Card>
          <Flex vertical gap={12}>
            <Alert
              type="success"
              showIcon
              title={
                theoryDone
                  ? 'Теоретичний курс складено'
                  : 'Курс призначено вашій групі'
              }
              description={
                theoryDone
                  ? 'Теорію пройдено. Далі — практика. Матеріали курсу для перегляду зараз недоступні, але ваш прогрес збережено.'
                  : 'Детальний контент курсу тимчасово недоступний. Спробуйте оновити сторінку пізніше.'
              }
            />
            <Text>
              Завершено: {completed} / {total || '—'} уроків
            </Text>
            <Progress percent={percent} status={percent >= 100 ? 'success' : 'active'} />
            <Flex gap={8} wrap>
              <Button type="primary" onClick={() => navigate('/student/progress')}>
                Моє навчання
              </Button>
              {theoryDone ? (
                <Button onClick={() => navigate('/student/practice')}>
                  Практичні заняття
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    void refetchProfile();
                    void refetchCourse();
                  }}
                >
                  Оновити
                </Button>
              )}
            </Flex>
          </Flex>
        </Card>
      </Flex>
    );
  }

  if (groupId && courseLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (isError || !current || !courseId) {
    const archivedOrDraft = courseErrorStatus === 403;
    return (
      <Flex vertical gap={16}>
        <Title level={3} style={{ margin: 0 }}>
          Теоретичний курс
        </Title>
        <Alert
          type="warning"
          showIcon
          title={
            archivedOrDraft
              ? 'Курс групи недоступний'
              : 'Для групи ще не призначено курс'
          }
          description={
            archivedOrDraft
              ? 'Курс призначено, але він у чернетці або в архіві. Адміністратор має опублікувати активний курс.'
              : 'Адміністратор має призначити групі активний опублікований теоретичний курс (картка групи → «Курс»).'
          }
          action={
            <Button
              type="link"
              size="small"
              onClick={() => {
                void refetchProfile();
                void refetchCourse();
              }}
            >
              Оновити
            </Button>
          }
        />
      </Flex>
    );
  }

  const doneCount = orderedLessons.filter(({ lesson }) => statusOf(lesson) === 'COMPLETED').length;

  return (
    <Flex vertical gap={16}>
      <Title level={3} style={{ margin: 0 }}>
        {(structure as { name?: string })?.name ?? 'Теоретичний курс'}
      </Title>

      <Card title="Прогрес">
        <Flex vertical gap={8}>
          <Text>
            Завершено: {doneCount} / {orderedLessons.length} уроків
          </Text>
          <Progress
            percent={
              orderedLessons.length
                ? Math.round((doneCount / orderedLessons.length) * 100)
                : progress?.percent ?? 0
            }
          />
          {currentLessonTitle ? <Text type="secondary">Поточний урок: {currentLessonTitle}</Text> : null}
        </Flex>
      </Card>

      {chapters.length === 0 ? (
        <Card>
          <Empty description="Контент курсу ще порожній" />
        </Card>
      ) : (
        <Collapse
          items={chapters.map((chapter) => ({
            key: chapter.id,
            label: `Тема: ${chapter.title}`,
            children: (
              <Flex vertical gap={12}>
                {(chapter.lessons ?? [])
                  .slice()
                  .sort((left, right) => left.position - right.position)
                  .map((lesson) => {
                    const status = statusOf(lesson);
                    const locked = isLocked(lesson.id);
                    const publishedTest = lesson.test?.status === 'PUBLISHED' ? lesson.test : null;
                    return (
                      <Card
                        key={lesson.id}
                        size="small"
                        title={lesson.title}
                        extra={<Tag>{PROGRESS_LABELS[status]}</Tag>}
                      >
                        {lesson.description ? (
                          <Paragraph type="secondary">{lesson.description}</Paragraph>
                        ) : null}
                        {locked ? (
                          <Alert
                            type="warning"
                            showIcon
                            title="Урок заблоковано"
                            description="Спочатку складіть тест попереднього уроку."
                          />
                        ) : (
                          <>
                            <Flex vertical gap={8}>
                              {(lesson.materials ?? []).map((material) => (
                                <div key={material.id}>
                                  <Text strong>
                                    {MATERIAL_TYPE_LABELS[material.type]} · {material.title}
                                  </Text>
                                  {material.body ? (
                                    material.type === 'TEXT' ? (
                                      <Paragraph>{material.body}</Paragraph>
                                    ) : (
                                      <Paragraph>
                                        <a href={material.body} target="_blank" rel="noreferrer">
                                          {material.body}
                                        </a>
                                      </Paragraph>
                                    )
                                  ) : null}
                                </div>
                              ))}
                            </Flex>
                            <Flex gap={8} wrap style={{ marginTop: 8 }}>
                              {status !== 'COMPLETED' && !publishedTest ? (
                                <Button
                                  type="primary"
                                  loading={isCompleting}
                                  onClick={() => {
                                    void completeLesson({ courseId, lessonId: lesson.id })
                                      .unwrap()
                                      .then(() => message.success('Урок завершено'))
                                      .catch((err: unknown) =>
                                        message.error(
                                          getApiErrorMessage(err, 'Не вдалося зберегти прогрес'),
                                        ),
                                      );
                                  }}
                                >
                                  Завершити урок
                                </Button>
                              ) : null}
                              {publishedTest ? (
                                <Button
                                  type={publishedTest.passed ? 'default' : 'primary'}
                                  onClick={() => void openTest(lesson)}
                                >
                                  {publishedTest.passed ? 'Результат тесту' : 'Пройти тест'}
                                </Button>
                              ) : null}
                            </Flex>
                            {publishedTest?.requiresLessonRetry ? (
                              <Alert
                                style={{ marginTop: 8 }}
                                type="warning"
                                showIcon
                                title="Пройдіть урок ще раз."
                                description="Ліміт спроб вичерпано. Після повторного входу знову буде 3 спроби."
                              />
                            ) : null}
                            {publishedTest && !publishedTest.passed ? (
                              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
                                Спроб залишилось: {publishedTest.attemptsLeft ?? '—'}
                              </Text>
                            ) : null}
                          </>
                        )}
                      </Card>
                    );
                  })}
              </Flex>
            ),
          }))}
        />
      )}
    </Flex>
  );
};
