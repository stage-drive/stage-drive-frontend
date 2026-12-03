import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Card,
  Collapse,
  Dropdown,
  Empty,
  Flex,
  Form,
  Input,
  Modal,
  Select,
  Skeleton,
  Tag,
  Upload,
  Typography,
} from 'antd';
import { EllipsisOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import {
  COURSE_LESSON_PUBLICATION_COLORS,
  COURSE_LESSON_PUBLICATION_LABELS,
  COURSE_PUBLICATION_COLORS,
  COURSE_PUBLICATION_LABELS,
  COURSE_STATUS_COLORS,
  COURSE_STATUS_LABELS,
  MATERIAL_TYPE_LABELS,
} from '@/modules/courses/constants';
import { DEFAULT_PASSING_SCORE, TEST_STATUS_COLORS, TEST_STATUS_LABELS } from '@/modules/tests/constants';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetTestsQuery, usePublishTestMutation, publicationStatusOf, type TestStatus } from '@/store/api/endpoints/testsApi';
import {
  useArchiveCourseLessonMutation,
  useCreateChapterMutation,
  useCreateCourseLessonMutation,
  useCreateCourseLessonTestMutation,
  useCreateMaterialMutation,
  useDeleteChapterMutation,
  useDeleteCourseLessonMutation,
  useGetCourseQuery,
  useUpdateChapterMutation,
  useUpdateCourseLessonMutation,
  useUpdateCourseLessonPublicationMutation,
  useUpdateCourseMutation,
  useUpdateCoursePublicationMutation,
  useUpdateMaterialMutation,
  useUploadMaterialMutation,
  type CourseChapter,
  type CourseLesson,
  type CourseMaterial,
  type CourseMaterialType,
} from '@/store/api/endpoints/coursesApi';

const { Title, Text, Paragraph } = Typography;

/** manage = ADMIN (курс + контент); content = TEACHER (лише теми/уроки/матеріали) */
export type CourseEditorMode = 'manage' | 'content' | 'view';

interface CourseEditorPageProps {
  mode?: CourseEditorMode;
  listPath?: string;
}

export const CourseEditorPage = ({
  mode = 'manage',
  listPath = '/admin/theory',
}: CourseEditorPageProps) => {
  const canEditCourse = mode === 'manage';
  const canEditContent = mode === 'manage' || mode === 'content';
  const { courseId = '' } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const { data, isLoading, isError } = useGetCourseQuery(courseId, { skip: !courseId });
  const [updateCourse] = useUpdateCourseMutation();
  const [updatePublication] = useUpdateCoursePublicationMutation();
  const [createChapter, { isLoading: isCreatingSection }] = useCreateChapterMutation();
  const [createLesson, { isLoading: isCreatingLesson }] = useCreateCourseLessonMutation();
  const [updateChapter, { isLoading: isUpdatingSection }] = useUpdateChapterMutation();
  const [updateLesson, { isLoading: isUpdatingLesson }] = useUpdateCourseLessonMutation();
  const [deleteChapter] = useDeleteChapterMutation();
  const [deleteLesson] = useDeleteCourseLessonMutation();
  const [updateLessonPublication] = useUpdateCourseLessonPublicationMutation();
  const [archiveLesson] = useArchiveCourseLessonMutation();
  const [createMaterial, { isLoading: isCreatingMaterial }] = useCreateMaterialMutation();
  const [updateMaterial, { isLoading: isUpdatingMaterial }] = useUpdateMaterialMutation();
  const [uploadMaterial, { isLoading: isUploadingMaterial }] = useUploadMaterialMutation();
  const [createLessonTest, { isLoading: isCreatingTest }] = useCreateCourseLessonTestMutation();
  const testsListPath = listPath.startsWith('/teacher') ? '/teacher/tests' : '/admin/tests';
  const staffCanListTests = canEditContent && !listPath.startsWith('/teacher');
  const {
    data: courseTests,
    isLoading: courseTestsLoading,
    isError: courseTestsError,
  } = useGetTestsQuery(undefined, { skip: !staffCanListTests });
  const [publishTest] = usePublishTestMutation();

  const [sectionOpen, setSectionOpen] = useState(false);
  const [lessonSectionId, setLessonSectionId] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<CourseChapter | null>(null);
  const [editingLesson, setEditingLesson] = useState<{
    chapterId: string;
    lesson: CourseLesson;
  } | null>(null);
  const [materialTarget, setMaterialTarget] = useState<{
    chapterId: string;
    lessonId: string;
  } | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<{
    chapterId: string;
    lessonId: string;
    material: CourseMaterial;
  } | null>(null);
  const [editCourseOpen, setEditCourseOpen] = useState(false);

  const [sectionForm] = Form.useForm<{ title: string; description?: string }>();
  const [editSectionForm] = Form.useForm<{ title: string; description?: string }>();
  const [lessonForm] = Form.useForm<{ title: string; description?: string }>();
  const [editLessonForm] = Form.useForm<{ title: string; description?: string }>();
  const [materialForm] = Form.useForm<{
    title: string;
    type: CourseMaterialType;
    body?: string;
  }>();
  const [editMaterialForm] = Form.useForm<{
    title: string;
    type: CourseMaterialType;
    body?: string;
  }>();
  const [courseForm] = Form.useForm<{ name: string; description?: string }>();

  const sections = useMemo(
    () =>
      (data?.chapters ?? [])
        .slice()
        .sort((left, right) => left.position - right.position)
        .map((chapter) => ({
          chapter,
          lessons: (chapter.lessons ?? [])
            .slice()
            .sort((left, right) => left.position - right.position),
        })),
    [data],
  );

  const testsByLessonId = useMemo(() => {
    const rank = (status: TestStatus) =>
      status === 'PUBLISHED' ? 2 : status === 'DRAFT' ? 1 : 0;
    const map = new Map<string, { id: string; status: TestStatus; name: string }>();
    const listed = Array.isArray(courseTests) ? courseTests : (courseTests?.tests ?? []);
    for (const test of listed) {
      const lessonId = test.lessonId || test.lesson?.id;
      if (!lessonId) continue;
      const status = publicationStatusOf(test);
      const current = map.get(lessonId);
      if (!current || rank(status) > rank(current.status)) {
        map.set(lessonId, { id: test.id, status, name: test.name });
      }
    }
    return map;
  }, [courseTests]);

  const resolveLessonTest = (lesson: CourseLesson) => {
    const listed = testsByLessonId.get(lesson.id);
    if (listed) return listed;
    if (lesson.test) {
      return {
        id: lesson.test.id,
        status: lesson.test.status,
        name: 'Тест уроку',
      };
    }
    return null;
  };

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (isError || !data) {
    return (
      <Flex vertical gap={16}>
        <Breadcrumb
          items={[{ title: <Link to={listPath}>Теоретичні курси</Link> }, { title: 'Курс' }]}
        />
        <Alert type="error" showIcon title="Не вдалося завантажити курс" />
      </Flex>
    );
  }

  const openLessonTest = (chapterId: string, lesson: CourseLesson) => {
    const existing = resolveLessonTest(lesson);
    if (existing && existing.status !== 'ARCHIVED') {
      navigate(`${testsListPath}/${existing.id}`);
      return;
    }
    void createLessonTest({
      courseId: data.id,
      chapterId,
      lessonId: lesson.id,
      body: {
        name: `Тест: ${lesson.title}`,
        passingScore: DEFAULT_PASSING_SCORE,
      },
    })
      .unwrap()
      .then((test) => {
        message.success('Тест створено');
        navigate(`${testsListPath}/${test.id}`);
      })
      .catch((err: unknown) =>
        message.error(getApiErrorMessage(err, 'Не вдалося створити тест')),
      );
  };

  const publishLessonTest = (testId: string) => {
    void publishTest(testId)
      .unwrap()
      .then(() =>
        message.success('Тест опубліковано. Тепер можна опублікувати урок.'),
      )
      .catch((err: unknown) =>
        message.error(getApiErrorMessage(err, 'Не вдалося опублікувати тест')),
      );
  };

  const toggleLessonPublication = (chapterId: string, lesson: CourseLesson) => {
    const publicationStatus = lesson.publicationStatus ?? 'DRAFT';
    const next = publicationStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    if (next === 'PUBLISHED') {
      const test = resolveLessonTest(lesson);
      if (!test && staffCanListTests && courseTestsLoading) {
        message.info('Перевіряємо тест уроку…');
        return;
      }
      const testIsNotPublished = !test
        ? staffCanListTests && !courseTestsLoading && !courseTestsError
        : test.status !== 'PUBLISHED';
      if (testIsNotPublished) {
        modal.confirm({
          title: test ? 'Спочатку опублікуйте тест' : 'Спочатку створіть тест',
          content: test
            ? 'Тест уже є, але він ще чернетка. Опублікуйте тест, після цього можна опублікувати урок.'
            : 'До уроку ще не створено тест. Створіть його, додайте питання й опублікуйте. Потім можна опублікувати урок.',
          okText: test ? 'Опублікувати тест' : 'Створити тест',
          cancelText: 'Закрити',
          onOk: () => {
            if (test) {
              publishLessonTest(test.id);
              return;
            }
            openLessonTest(chapterId, lesson);
          },
        });
        return;
      }
    }
    void updateLessonPublication({
      courseId: data.id,
      chapterId,
      lessonId: lesson.id,
      body: { publicationStatus: next },
    })
      .unwrap()
      .then(() =>
        message.success(
          next === 'PUBLISHED' ? 'Урок опубліковано' : 'Урок знято з публікації',
        ),
      )
      .catch((err: unknown) =>
        message.error(getApiErrorMessage(err, 'Не вдалося змінити публікацію')),
      );
  };

  return (
    <Flex vertical gap={24}>
      <Breadcrumb
        items={[{ title: <Link to={listPath}>Теоретичні курси</Link> }, { title: data.name }]}
      />

      <Card>
        <Flex vertical gap={12}>
          <Flex justify="space-between" gap={12} wrap>
            <Flex align="center" gap={8} wrap>
              <Title level={3} style={{ margin: 0 }}>
                {data.name}
              </Title>
              <Tag color={COURSE_STATUS_COLORS[data.status]}>
                {COURSE_STATUS_LABELS[data.status]}
              </Tag>
              <Tag color={COURSE_PUBLICATION_COLORS[data.publicationStatus]}>
                {COURSE_PUBLICATION_LABELS[data.publicationStatus]}
              </Tag>
            </Flex>
            <Flex gap={8} wrap>
              {canEditCourse ? (
                <>
                  <Button
                    onClick={() => {
                      courseForm.setFieldsValue({
                        name: data.name,
                        description: data.description ?? undefined,
                      });
                      setEditCourseOpen(true);
                    }}
                  >
                    Редагувати курс
                  </Button>
                  <Button
                    type={data.publicationStatus === 'PUBLISHED' ? 'default' : 'primary'}
                    onClick={() => {
                      const next =
                        data.publicationStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
                      void updatePublication({
                        id: data.id,
                        body: { publicationStatus: next },
                      })
                        .unwrap()
                        .then(() =>
                          message.success(
                            next === 'PUBLISHED' ? 'Курс опубліковано' : 'Курс знято з публікації',
                          ),
                        )
                        .catch((err: unknown) =>
                          message.error(getApiErrorMessage(err, 'Не вдалося змінити публікацію')),
                        );
                    }}
                  >
                    {data.publicationStatus === 'PUBLISHED'
                      ? 'Зняти з публікації'
                      : 'Опублікувати'}
                  </Button>
                </>
              ) : null}
              {canEditContent ? (
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setSectionOpen(true)}>
                  Додати тему
                </Button>
              ) : null}
            </Flex>
          </Flex>
          {data.description ? <Paragraph type="secondary">{data.description}</Paragraph> : null}
          <Alert
            type="info"
            showIcon
            title="Як влаштований курс"
            description="Один курс на всю школу. Всередині — теми і уроки. Відео YouTube додається як матеріал уроку, очне заняття ставиться в розкладі. Студенти побачать урок лише після того, як ви опублікуєте його тест, а потім сам урок."
          />
        </Flex>
      </Card>

      {courseTestsError ? (
        <Alert
          type="warning"
          showIcon
          title="Не вдалося перевірити тести уроків"
          description="Оновіть сторінку. Без списку тестів не видно, який урок уже має тест."
        />
      ) : null}

      {sections.length === 0 ? (
        <Card>
          <Empty
            description={
              <Flex vertical gap={8} align="center">
                <Text>У курсі ще немає тем.</Text>
                <Text type="secondary">
                  Додайте тему «Дорожні знаки», потім уроки: Попереджувальні знаки, Знаки пріоритету…
                </Text>
              </Flex>
            }
          >
            {canEditContent ? (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setSectionOpen(true)}>
                Додати першу тему
              </Button>
            ) : null}
          </Empty>
        </Card>
      ) : (
        <Collapse
          defaultActiveKey={sections.map(({ chapter }) => chapter.id)}
          items={sections.map(({ chapter, lessons }) => ({
            key: chapter.id,
            label: (
              <Flex align="center" justify="space-between" gap={12} wrap style={{ width: '100%' }}>
                <Text strong>Тема: {chapter.title}</Text>
                {canEditContent ? (
                  <span onClick={(event) => event.stopPropagation()}>
                    <Dropdown
                      trigger={['click']}
                      menu={{
                        items: [
                          { key: 'edit', label: 'Редагувати тему' },
                          { key: 'delete', label: 'Видалити тему', danger: true },
                        ],
                        onClick: ({ key }) => {
                          if (key === 'edit') {
                            setEditingSection(chapter);
                            editSectionForm.setFieldsValue({
                              title: chapter.title,
                              description: chapter.description ?? undefined,
                            });
                            return;
                          }
                          if (key === 'delete') {
                            modal.confirm({
                              title: 'Видалити тему?',
                              content: 'Уроки та матеріали цієї теми також будуть видалені.',
                              okText: 'Видалити',
                              okButtonProps: { danger: true },
                              cancelText: 'Скасувати',
                              onOk: async () => {
                                try {
                                  await deleteChapter({
                                    courseId: data.id,
                                    chapterId: chapter.id,
                                  }).unwrap();
                                  message.success('Тему видалено');
                                } catch (err: unknown) {
                                  message.error(
                                    getApiErrorMessage(err, 'Не вдалося видалити тему'),
                                  );
                                }
                              },
                            });
                          }
                        },
                      }}
                    >
                      <Button
                        type="text"
                        size="small"
                        icon={<EllipsisOutlined />}
                        aria-label="Дії з темою"
                      />
                    </Dropdown>
                  </span>
                ) : null}
              </Flex>
            ),
            children: (
              <Flex vertical gap={12}>
                {lessons.length === 0 ? (
                  <Text type="secondary">
                    У темі ще немає уроків. Додайте, наприклад: Попереджувальні знаки.
                  </Text>
                ) : (
                  lessons.map((lesson) => {
                    const publicationStatus = lesson.publicationStatus ?? 'DRAFT';
                    const isArchived = lesson.status === 'ARCHIVED';
                    const lessonTest = resolveLessonTest(lesson);
                    const nextAction = (() => {
                      if (isArchived || !canEditContent) return null;
                      if (!lessonTest || lessonTest.status === 'ARCHIVED') {
                        return {
                          key: 'create-test',
                          label: 'Створити тест',
                          loading: isCreatingTest,
                          onClick: () => openLessonTest(chapter.id, lesson),
                        };
                      }
                      if (lessonTest.status === 'DRAFT') {
                        return {
                          key: 'open-test',
                          label: 'Дописати і опублікувати тест',
                          loading: isCreatingTest,
                          onClick: () => openLessonTest(chapter.id, lesson),
                        };
                      }
                      if (publicationStatus !== 'PUBLISHED') {
                        return {
                          key: 'publish-lesson',
                          label: 'Опублікувати урок',
                          loading: false,
                          onClick: () => toggleLessonPublication(chapter.id, lesson),
                        };
                      }
                      return null;
                    })();

                    const moreItems: MenuProps['items'] = [
                      {
                        key: 'edit',
                        label: 'Редагувати урок',
                      },
                      ...(lessonTest && lessonTest.status !== 'ARCHIVED'
                        ? [
                            {
                              key: 'open-test',
                              label: 'Відкрити тест',
                            },
                          ]
                        : []),
                      ...(!isArchived && publicationStatus === 'PUBLISHED'
                        ? [
                            {
                              key: 'toggle-publication',
                              label: 'Зняти урок з публікації',
                            },
                          ]
                        : []),
                      ...(!isArchived &&
                      publicationStatus !== 'PUBLISHED' &&
                      lessonTest?.status === 'PUBLISHED'
                        ? [
                            {
                              key: 'toggle-publication',
                              label: 'Опублікувати урок',
                            },
                          ]
                        : []),
                      ...(!isArchived
                        ? [
                            {
                              key: 'archive',
                              label: 'Архівувати',
                            },
                          ]
                        : []),
                      {
                        type: 'divider' as const,
                      },
                      {
                        key: 'delete',
                        label: 'Видалити урок',
                        danger: true,
                      },
                    ];

                    return (
                      <Card
                        key={lesson.id}
                        size="small"
                        title={
                          <Flex align="center" gap={8} wrap>
                            <span>Урок: {lesson.title}</span>
                            <Tag color={COURSE_LESSON_PUBLICATION_COLORS[publicationStatus]}>
                              {COURSE_LESSON_PUBLICATION_LABELS[publicationStatus]}
                            </Tag>
                            {lessonTest && lessonTest.status !== 'ARCHIVED' ? (
                              <Tag color={TEST_STATUS_COLORS[lessonTest.status]}>
                                Тест: {TEST_STATUS_LABELS[lessonTest.status]}
                              </Tag>
                            ) : staffCanListTests && !courseTestsLoading && !courseTestsError ? (
                              <Tag color="orange">Немає тесту</Tag>
                            ) : null}
                            {isArchived ? <Tag color="default">Архів</Tag> : null}
                          </Flex>
                        }
                        extra={
                          canEditContent ? (
                            <Flex gap={8} align="center" wrap>
                              {nextAction ? (
                                <Button
                                  type="primary"
                                  size="small"
                                  loading={nextAction.loading}
                                  onClick={nextAction.onClick}
                                >
                                  {nextAction.label}
                                </Button>
                              ) : null}
                              <Dropdown
                                trigger={['click']}
                                menu={{
                                  items: moreItems,
                                  onClick: ({ key }) => {
                                    if (key === 'edit') {
                                      setEditingLesson({ chapterId: chapter.id, lesson });
                                      editLessonForm.setFieldsValue({
                                        title: lesson.title,
                                        description: lesson.description ?? undefined,
                                      });
                                      return;
                                    }
                                    if (key === 'open-test') {
                                      openLessonTest(chapter.id, lesson);
                                      return;
                                    }
                                    if (key === 'toggle-publication') {
                                      toggleLessonPublication(chapter.id, lesson);
                                      return;
                                    }
                                    if (key === 'archive') {
                                      modal.confirm({
                                        title: 'Архівувати урок?',
                                        okText: 'Архівувати',
                                        cancelText: 'Скасувати',
                                        onOk: async () => {
                                          try {
                                            await archiveLesson({
                                              courseId: data.id,
                                              chapterId: chapter.id,
                                              lessonId: lesson.id,
                                            }).unwrap();
                                            message.success('Урок архівовано');
                                          } catch (err: unknown) {
                                            message.error(
                                              getApiErrorMessage(
                                                err,
                                                'Не вдалося архівувати урок',
                                              ),
                                            );
                                          }
                                        },
                                      });
                                      return;
                                    }
                                    if (key === 'delete') {
                                      modal.confirm({
                                        title: 'Видалити урок?',
                                        okText: 'Видалити',
                                        okButtonProps: { danger: true },
                                        cancelText: 'Скасувати',
                                        onOk: async () => {
                                          try {
                                            await deleteLesson({
                                              courseId: data.id,
                                              chapterId: chapter.id,
                                              lessonId: lesson.id,
                                            }).unwrap();
                                            message.success('Урок видалено');
                                          } catch (err: unknown) {
                                            message.error(
                                              getApiErrorMessage(err, 'Не вдалося видалити урок'),
                                            );
                                          }
                                        },
                                      });
                                    }
                                  },
                                }}
                              >
                                <Button
                                  type="text"
                                  size="small"
                                  icon={<EllipsisOutlined />}
                                  aria-label="Інші дії з уроком"
                                />
                              </Dropdown>
                            </Flex>
                          ) : null
                        }
                      >
                        {lesson.description ? (
                          <Paragraph type="secondary">{lesson.description}</Paragraph>
                        ) : null}
                        {!isArchived &&
                        publicationStatus === 'PUBLISHED' &&
                        (!lessonTest || lessonTest.status !== 'PUBLISHED') ? (
                          <Text type="secondary">
                            {lessonTest?.status === 'DRAFT'
                              ? 'Урок уже відкритий студентам, але тест ще чернетка. Допишіть питання і опублікуйте тест на його сторінці.'
                              : 'Урок уже відкритий студентам, але тесту немає. Створіть і опублікуйте тест.'}
                          </Text>
                        ) : null}
                        {!isArchived &&
                        publicationStatus !== 'PUBLISHED' &&
                        (!lessonTest || lessonTest.status !== 'PUBLISHED') ? (
                          <Text type="secondary">
                            {lessonTest?.status === 'DRAFT'
                              ? 'Відкрийте тест, додайте питання і опублікуйте його — там же можна одразу опублікувати урок.'
                              : 'Без опублікованого тесту студенти цей урок не побачать.'}
                          </Text>
                        ) : null}
                        <Flex vertical gap={8}>
                          {(lesson.materials ?? []).map((material) => (
                            <Flex
                              key={material.id}
                              align="center"
                              justify="space-between"
                              gap={8}
                              wrap
                            >
                              <Text>
                                {MATERIAL_TYPE_LABELS[material.type]} · {material.title}
                                {material.url ? (
                                  <Text type="secondary"> · файл</Text>
                                ) : null}
                              </Text>
                              {canEditContent && material.type !== 'FILE' ? (
                                <Button
                                  type="link"
                                  size="small"
                                  onClick={() => {
                                    setEditingMaterial({
                                      chapterId: chapter.id,
                                      lessonId: lesson.id,
                                      material,
                                    });
                                    editMaterialForm.setFieldsValue({
                                      title: material.title,
                                      type: material.type,
                                      body: material.body ?? undefined,
                                    });
                                  }}
                                >
                                  Редагувати
                                </Button>
                              ) : null}
                            </Flex>
                          ))}
                        </Flex>
                        {canEditContent ? (
                          <div style={{ marginTop: 8 }}>
                            <Dropdown
                              trigger={['click']}
                              menu={{
                                items: [
                                  {
                                    key: 'text-link-video',
                                    label: 'Текст, посилання або відео',
                                    onClick: () =>
                                      setMaterialTarget({
                                        chapterId: chapter.id,
                                        lessonId: lesson.id,
                                      }),
                                  },
                                  {
                                    key: 'file',
                                    label: (
                                      <Upload
                                        accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"
                                        showUploadList={false}
                                        beforeUpload={(file) => {
                                          const formData = new FormData();
                                          formData.append('file', file);
                                          formData.append('title', file.name);
                                          void uploadMaterial({
                                            courseId: data.id,
                                            chapterId: chapter.id,
                                            lessonId: lesson.id,
                                            body: formData,
                                          })
                                            .unwrap()
                                            .then(() => message.success('Файл завантажено'))
                                            .catch((err: unknown) =>
                                              message.error(
                                                getApiErrorMessage(
                                                  err,
                                                  'Не вдалося завантажити файл',
                                                ),
                                              ),
                                            );
                                          return false;
                                        }}
                                      >
                                        <span>
                                          <UploadOutlined /> Завантажити файл
                                        </span>
                                      </Upload>
                                    ),
                                  },
                                ],
                              }}
                            >
                              <Button
                                size="small"
                                icon={<PlusOutlined />}
                                loading={isUploadingMaterial}
                              >
                                Додати матеріал
                              </Button>
                            </Dropdown>
                          </div>
                        ) : null}
                      </Card>
                    );
                  })
                )}
                {canEditContent ? (
                  <Button
                    type="link"
                    size="small"
                    icon={<PlusOutlined />}
                    style={{ paddingInline: 0, height: 24, fontSize: 12, alignSelf: 'flex-start' }}
                    onClick={() => setLessonSectionId(chapter.id)}
                  >
                    Додати урок
                  </Button>
                ) : null}
              </Flex>
            ),
          }))}
        />
      )}

      <Modal
        centered
        title="Редагувати курс"
        open={editCourseOpen}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => setEditCourseOpen(false)}
        onOk={() =>
          void courseForm.validateFields().then(async (values) => {
            try {
              await updateCourse({
                id: data.id,
                body: {
                  name: values.name.trim(),
                  description: values.description?.trim() || null,
                },
              }).unwrap();
              message.success('Курс збережено');
              setEditCourseOpen(false);
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося зберегти курс'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={courseForm} layout="vertical">
          <Form.Item
            label="Назва курсу"
            name="name"
            rules={[{ required: true }, { max: 120 }]}
            extra="Назва контенту, не групи."
          >
            <Input placeholder="Правила дорожнього руху" />
          </Form.Item>
          <Form.Item label="Опис" name="description" rules={[{ max: 2000 }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        centered
        title="Нова тема"
        open={sectionOpen}
        confirmLoading={isCreatingSection}
        okText="Додати"
        cancelText="Скасувати"
        onCancel={() => {
          setSectionOpen(false);
          sectionForm.resetFields();
        }}
        onOk={() =>
          void sectionForm.validateFields().then(async (values) => {
            try {
              await createChapter({
                courseId: data.id,
                body: {
                  title: values.title.trim(),
                  description: values.description?.trim() || null,
                },
              }).unwrap();
              message.success('Тему додано. Тепер додайте уроки.');
              setSectionOpen(false);
              sectionForm.resetFields();
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося додати тему'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={sectionForm} layout="vertical">
          <Form.Item
            label="Назва теми"
            name="title"
            rules={[{ required: true, message: 'Введіть назву теми' }, { max: 200 }]}
            extra="Наприклад: Дорожні знаки, Дорожня розмітка, Проїзд перехресть"
          >
            <Input placeholder="Дорожні знаки" />
          </Form.Item>
          <Form.Item label="Опис" name="description" rules={[{ max: 2000 }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        centered
        title="Редагувати тему"
        open={Boolean(editingSection)}
        confirmLoading={isUpdatingSection}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => {
          setEditingSection(null);
          editSectionForm.resetFields();
        }}
        onOk={() =>
          void editSectionForm.validateFields().then(async (values) => {
            if (!editingSection) return;
            try {
              await updateChapter({
                courseId: data.id,
                chapterId: editingSection.id,
                body: {
                  title: values.title.trim(),
                  description: values.description?.trim() || null,
                },
              }).unwrap();
              message.success('Тему збережено');
              setEditingSection(null);
              editSectionForm.resetFields();
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося зберегти тему'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={editSectionForm} layout="vertical">
          <Form.Item
            label="Назва теми"
            name="title"
            rules={[{ required: true, message: 'Введіть назву теми' }, { max: 200 }]}
          >
            <Input placeholder="Дорожні знаки" />
          </Form.Item>
          <Form.Item label="Опис" name="description" rules={[{ max: 2000 }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        centered
        title="Новий урок"
        open={Boolean(lessonSectionId)}
        confirmLoading={isCreatingLesson}
        okText="Додати"
        cancelText="Скасувати"
        onCancel={() => {
          setLessonSectionId(null);
          lessonForm.resetFields();
        }}
        onOk={() =>
          void lessonForm.validateFields().then(async (values) => {
            if (!lessonSectionId) return;
            try {
              await createLesson({
                courseId: data.id,
                chapterId: lessonSectionId,
                body: {
                  title: values.title.trim(),
                  description: values.description?.trim() || null,
                },
              }).unwrap();
              message.success('Урок додано. Його можна обрати в розкладі.');
              setLessonSectionId(null);
              lessonForm.resetFields();
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося додати урок'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={lessonForm} layout="vertical">
          <Form.Item
            label="Назва уроку"
            name="title"
            rules={[{ required: true, message: 'Введіть назву уроку' }, { max: 200 }]}
            extra="Як у ПДР: Попереджувальні знаки, Знаки пріоритету…"
          >
            <Input placeholder="Попереджувальні знаки" />
          </Form.Item>
          <Form.Item label="Опис" name="description" rules={[{ max: 2000 }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        centered
        title="Редагувати урок"
        open={Boolean(editingLesson)}
        confirmLoading={isUpdatingLesson}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => {
          setEditingLesson(null);
          editLessonForm.resetFields();
        }}
        onOk={() =>
          void editLessonForm.validateFields().then(async (values) => {
            if (!editingLesson) return;
            try {
              await updateLesson({
                courseId: data.id,
                chapterId: editingLesson.chapterId,
                lessonId: editingLesson.lesson.id,
                body: {
                  title: values.title.trim(),
                  description: values.description?.trim() || null,
                },
              }).unwrap();
              message.success('Урок збережено');
              setEditingLesson(null);
              editLessonForm.resetFields();
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося зберегти урок'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={editLessonForm} layout="vertical">
          <Form.Item
            label="Назва уроку"
            name="title"
            rules={[{ required: true, message: 'Введіть назву уроку' }, { max: 200 }]}
          >
            <Input placeholder="Попереджувальні знаки" />
          </Form.Item>
          <Form.Item label="Опис" name="description" rules={[{ max: 2000 }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        centered
        title="Новий матеріал"
        open={Boolean(materialTarget)}
        confirmLoading={isCreatingMaterial}
        okText="Додати"
        cancelText="Скасувати"
        onCancel={() => setMaterialTarget(null)}
        onOk={() =>
          void materialForm.validateFields().then(async (values) => {
            if (!materialTarget) return;
            try {
              await createMaterial({
                courseId: data.id,
                chapterId: materialTarget.chapterId,
                lessonId: materialTarget.lessonId,
                body: {
                  title: values.title.trim(),
                  type: values.type,
                  body: values.body?.trim() || null,
                },
              }).unwrap();
              message.success('Матеріал додано');
              setMaterialTarget(null);
              materialForm.resetFields();
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося додати матеріал'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={materialForm} layout="vertical" initialValues={{ type: 'TEXT' }}>
          <Form.Item label="Назва" name="title" rules={[{ required: true }, { max: 200 }]}>
            <Input />
          </Form.Item>
          <Form.Item
            label="Тип"
            name="type"
            rules={[{ required: true }]}
            extra="«Відео» / «Посилання» — для самостійного online (наприклад YouTube)."
          >
            <Select
              options={[
                { value: 'TEXT', label: 'Текст' },
                { value: 'LINK', label: 'Посилання (YouTube, ПДР…)' },
                { value: 'VIDEO', label: 'Відео (YouTube / URL)' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Вміст / URL" name="body" rules={[{ max: 20000 }]}>
            <Input.TextArea rows={4} placeholder="Текст або https://youtube.com/..." />
          </Form.Item>
          <Text type="secondary">Файл додавайте кнопкою «Завантажити файл» на картці уроку.</Text>
        </Form>
      </Modal>

      <Modal
        centered
        title="Редагувати матеріал"
        open={Boolean(editingMaterial)}
        confirmLoading={isUpdatingMaterial}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => {
          setEditingMaterial(null);
          editMaterialForm.resetFields();
        }}
        onOk={() =>
          void editMaterialForm.validateFields().then(async (values) => {
            if (!editingMaterial) return;
            try {
              await updateMaterial({
                courseId: data.id,
                chapterId: editingMaterial.chapterId,
                lessonId: editingMaterial.lessonId,
                materialId: editingMaterial.material.id,
                body: {
                  title: values.title.trim(),
                  type: values.type,
                  body: values.body?.trim() || null,
                },
              }).unwrap();
              message.success('Матеріал оновлено');
              setEditingMaterial(null);
              editMaterialForm.resetFields();
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося оновити матеріал'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={editMaterialForm} layout="vertical">
          <Form.Item label="Назва" name="title" rules={[{ required: true }, { max: 200 }]}>
            <Input />
          </Form.Item>
          <Form.Item
            label="Тип"
            name="type"
            rules={[{ required: true }]}
            extra="«Відео» / «Посилання» — для самостійного online (наприклад YouTube)."
          >
            <Select
              options={[
                { value: 'TEXT', label: 'Текст' },
                { value: 'LINK', label: 'Посилання (YouTube, ПДР…)' },
                { value: 'VIDEO', label: 'Відео (YouTube / URL)' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Вміст / URL" name="body" rules={[{ max: 20000 }]}>
            <Input.TextArea rows={4} placeholder="Текст або https://youtube.com/..." />
          </Form.Item>
        </Form>
      </Modal>
    </Flex>
  );
};
