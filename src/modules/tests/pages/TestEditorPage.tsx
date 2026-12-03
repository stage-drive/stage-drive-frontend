import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Card,
  Dropdown,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  Skeleton,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { QuestionEditorModal } from '@/modules/tests/components/QuestionEditorModal';
import { findCourseLesson, LessonName } from '@/modules/tests/components/LessonName';
import {
  QUESTION_TYPE_LABELS,
  TEST_RESULT_COLORS,
  TEST_RESULT_LABELS,
  TEST_STATUS_COLORS,
  TEST_STATUS_LABELS,
} from '@/modules/tests/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useGetCourseQuery,
  useUpdateCourseLessonPublicationMutation,
} from '@/store/api/endpoints/coursesApi';
import {
  useArchiveTestMutation,
  useCreateQuestionMutation,
  useDeleteQuestionMutation,
  useGetTestQuery,
  useGetTestResultsQuery,
  usePublishTestMutation,
  useUnpublishTestMutation,
  useUpdateQuestionMutation,
  useUpdateTestMutation,
  publicationStatusOf,
  type CreateQuestionRequest,
  type TestQuestion,
  type UpdateQuestionRequest,
  type UpdateTestRequest,
} from '@/store/api/endpoints/testsApi';

const { Title, Text, Paragraph } = Typography;

interface TestEditorPageProps {
  mode?: 'manage' | 'view';
  listPath?: string;
}

export const TestEditorPage = ({
  mode = 'manage',
  listPath = '/admin/tests',
}: TestEditorPageProps) => {
  const { testId = '' } = useParams<{ testId: string }>();
  const { message, modal } = App.useApp();
  const canEdit = mode === 'manage';
  const { rowSelection } = useTableSelection();
  const { data, isLoading, isError, refetch } = useGetTestQuery(testId, { skip: !testId });
  const { data: resultsData, isLoading: resultsLoading } = useGetTestResultsQuery(testId, {
    skip: !testId,
  });
  const [updateTest, { isLoading: isSaving }] = useUpdateTestMutation();
  const [publishTest, { isLoading: isPublishing }] = usePublishTestMutation();
  const [unpublishTest, { isLoading: isUnpublishing }] = useUnpublishTestMutation();
  const [archiveTest, { isLoading: isArchiving }] = useArchiveTestMutation();
  const [createQuestion, { isLoading: isCreatingQuestion }] = useCreateQuestionMutation();
  const [updateQuestion, { isLoading: isUpdatingQuestion }] = useUpdateQuestionMutation();
  const [deleteQuestion] = useDeleteQuestionMutation();
  const [publishLesson, { isLoading: isPublishingLesson }] =
    useUpdateCourseLessonPublicationMutation();
  const [metaForm] = Form.useForm<UpdateTestRequest>();
  const [questionOpen, setQuestionOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<TestQuestion | null>(null);

  const courseId = data?.courseId ?? data?.lesson?.courseId ?? '';
  const coursesListPath = listPath.replace(/\/tests$/, '/theory');
  const coursePath = courseId ? `${coursesListPath}/${courseId}` : coursesListPath;
  const { data: course } = useGetCourseQuery(courseId, { skip: !courseId });
  const lessonMatch =
    findCourseLesson(course, data?.lessonId) ?? findCourseLesson(course, data?.courseLessonId);
  const lessonPublication = lessonMatch?.lesson.publicationStatus ?? 'DRAFT';
  const lessonNeedsPublish = Boolean(
    canEdit && courseId && lessonMatch && lessonPublication !== 'PUBLISHED',
  );

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити тест"
        action={
          <Button size="small" onClick={() => void refetch()}>
            Повторити
          </Button>
        }
      />
    );
  }

  const questions = (data.questions ?? []).slice().sort((a, b) => a.position - b.position);
  const testStatus = publicationStatusOf(data);

  const onPublishLesson = () => {
    if (!courseId || !lessonMatch) return;
    void publishLesson({
      courseId,
      chapterId: lessonMatch.chapter.id,
      lessonId: lessonMatch.lesson.id,
      body: { publicationStatus: 'PUBLISHED' },
    })
      .unwrap()
      .then(() => message.success('Урок опубліковано. Студенти його вже бачать.'))
      .catch((err: unknown) =>
        message.error(getApiErrorMessage(err, 'Не вдалося опублікувати урок')),
      );
  };

  const onPublishTest = () => {
    void publishTest(testId)
      .unwrap()
      .then(() => {
        if (lessonNeedsPublish) {
          message.success('Тест опубліковано. Далі опублікуйте урок кнопкою нижче.');
          return;
        }
        message.success('Тест опубліковано');
      })
      .catch((err: unknown) =>
        message.error(getApiErrorMessage(err, 'Не вдалося опублікувати тест')),
      );
  };

  const saveMeta = async (values: UpdateTestRequest) => {
    try {
      await updateTest({
        id: testId,
        body: {
          name: values.name?.trim(),
          ...(values.description?.trim() ? { description: values.description.trim() } : {}),
          passingScore: values.passingScore,
          maxAttempts: values.maxAttempts,
          ...(values.timeLimitMinutes ? { timeLimitMinutes: values.timeLimitMinutes } : {}),
        },
      }).unwrap();
      message.success('Тест оновлено');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося зберегти тест'));
    }
  };

  const onSaveQuestion = async (body: CreateQuestionRequest | UpdateQuestionRequest) => {
    try {
      if (editingQuestion) {
        await updateQuestion({
          testId,
          questionId: editingQuestion.id,
          body,
        }).unwrap();
        message.success('Питання оновлено');
      } else {
        await createQuestion({
          testId,
          body: body as CreateQuestionRequest,
        }).unwrap();
        message.success('Питання додано');
      }
      setQuestionOpen(false);
      setEditingQuestion(null);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося зберегти питання'));
    }
  };

  return (
    <Flex vertical gap={16}>
      <Breadcrumb
        items={[
          { title: <Link to={listPath}>Тести</Link> },
          ...(courseId
            ? [
                {
                  title: (
                    <Link to={coursePath}>{course?.name ?? data.lesson?.courseName ?? 'Курс'}</Link>
                  ),
                },
              ]
            : []),
          { title: data.name },
        ]}
      />

      <Flex align="flex-start" justify="space-between" gap={12} wrap>
        <Flex vertical gap={8} style={{ minWidth: 0, flex: 1 }}>
          <Flex align="center" gap={8} wrap>
            <Title level={3} style={{ margin: 0 }}>
              {data.name}
            </Title>
            <Tag color={TEST_STATUS_COLORS[testStatus]}>
              {TEST_STATUS_LABELS[testStatus]}
            </Tag>
          </Flex>
          <Text type="secondary">
            <LessonName
              courseId={courseId || undefined}
              lessonId={data.lessonId}
              courseLessonId={data.courseLessonId}
              title={data.lesson?.title}
              chapterTitle={data.lesson?.chapterTitle}
              courseName={data.lesson?.courseName}
            />
          </Text>
        </Flex>
        <Flex align="center" gap={8} wrap>
          {courseId ? (
            <Link to={coursePath}>
              <Button>До курсу</Button>
            </Link>
          ) : null}
          {canEdit && testStatus === 'DRAFT' ? (
            <Button
              type="primary"
              loading={isPublishing}
              disabled={questions.length === 0}
              onClick={onPublishTest}
            >
              Опублікувати тест
            </Button>
          ) : null}
          {canEdit && testStatus === 'PUBLISHED' && lessonNeedsPublish ? (
            <Button type="primary" loading={isPublishingLesson} onClick={onPublishLesson}>
              Опублікувати урок
            </Button>
          ) : null}
          {canEdit && testStatus === 'PUBLISHED' ? (
            <Button
              loading={isUnpublishing}
              onClick={() => {
                void unpublishTest(testId)
                  .unwrap()
                  .then(() => message.success('Тест знято з публікації'))
                  .catch((err: unknown) =>
                    message.error(getApiErrorMessage(err, 'Не вдалося зняти тест з публікації')),
                  );
              }}
            >
              Зняти тест з публікації
            </Button>
          ) : null}
        </Flex>
      </Flex>

      {testStatus === 'DRAFT' ? (
        <Alert
          type="info"
          showIcon
          title={
            questions.length === 0
              ? 'Додайте питання, потім опублікуйте тест'
              : 'Тест ще не опубліковано'
          }
          description={
            questions.length === 0
              ? 'Поки немає жодного питання, тест опублікувати не можна.'
              : lessonNeedsPublish
                ? 'Опублікуйте тест. Далі тут же з’явиться кнопка «Опублікувати урок» — повертатися в курс не потрібно.'
                : 'Натисніть «Опублікувати тест» угорі сторінки.'
          }
        />
      ) : null}
      {testStatus === 'PUBLISHED' && lessonNeedsPublish ? (
        <Alert
          type="success"
          showIcon
          title="Тест готовий. Залишилось відкрити урок студентам"
          description="Натисніть «Опублікувати урок» — без повернення в курс."
          action={
            <Button type="primary" loading={isPublishingLesson} onClick={onPublishLesson}>
              Опублікувати урок
            </Button>
          }
        />
      ) : null}
      {testStatus === 'PUBLISHED' && !lessonNeedsPublish ? (
        <Alert
          type="success"
          showIcon
          title="Тест і урок опубліковано"
          description={
            courseId ? (
              <span>
                Студенти вже бачать цей урок.{' '}
                <Link to={coursePath}>Повернутися до курсу</Link>
              </span>
            ) : (
              'Студенти вже бачать цей урок.'
            )
          }
        />
      ) : null}

      <Tabs
        items={[
          {
            key: 'settings',
            label: 'Налаштування',
            children: (
              <Card>
                <Form
                  form={metaForm}
                  layout="vertical"
                  initialValues={{
                    name: data.name,
                    description: data.description ?? undefined,
                    passingScore: data.passingScore,
                    maxAttempts: data.maxAttempts,
                    timeLimitMinutes: data.timeLimitMinutes ?? undefined,
                  }}
                  onFinish={(values) => void saveMeta(values)}
                  disabled={!canEdit || testStatus === 'ARCHIVED'}
                >
                  <Form.Item
                    label="Назва"
                    name="name"
                    rules={[{ required: true, message: 'Вкажіть назву' }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item label="Опис" name="description">
                    <Input.TextArea rows={2} />
                  </Form.Item>
                  <Form.Item
                    label="Прохідний бал, %"
                    name="passingScore"
                    rules={[{ required: true }]}
                  >
                    <InputNumber min={1} max={100} style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Максимум спроб" name="maxAttempts" rules={[{ required: true }]}>
                    <InputNumber min={1} max={10} style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Ліміт часу, хв" name="timeLimitMinutes">
                    <InputNumber min={1} max={180} style={{ width: '100%' }} />
                  </Form.Item>
                  {canEdit ? (
                    <Flex gap={8} wrap>
                      <Button type="primary" htmlType="submit" loading={isSaving}>
                        Зберегти
                      </Button>
                      {testStatus !== 'ARCHIVED' ? (
                        <Button
                          danger
                          loading={isArchiving}
                          onClick={() => {
                            void archiveTest(testId)
                              .unwrap()
                              .then(() => message.success('Тест архівовано'))
                              .catch((err: unknown) =>
                                message.error(
                                  getApiErrorMessage(err, 'Не вдалося архівувати тест'),
                                ),
                              );
                          }}
                        >
                          Архівувати
                        </Button>
                      ) : null}
                    </Flex>
                  ) : null}
                </Form>
              </Card>
            ),
          },
          {
            key: 'questions',
            label: `Питання (${questions.length})`,
            children: (
              <Flex vertical gap={12}>
                {canEdit && testStatus !== 'ARCHIVED' ? (
                  <div>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => {
                        setEditingQuestion(null);
                        setQuestionOpen(true);
                      }}
                    >
                      Додати питання
                    </Button>
                  </div>
                ) : null}
                {questions.length === 0 ? (
                  <Card>
                    <Empty description="Додайте хоча б одне питання перед публікацією" />
                  </Card>
                ) : (
                  <Table
                    rowKey="id"
                    rowSelection={rowSelection}
                    pagination={false}
                    dataSource={questions}
                    style={{ width: '100%' }}
                    columns={[
                      {
                        title: '#',
                        dataIndex: 'position',
                        width: 60,
                      },
                      { title: 'Питання', dataIndex: 'text' },
                      {
                        title: 'Тип',
                        dataIndex: 'type',
                        render: (value: TestQuestion['type']) => QUESTION_TYPE_LABELS[value],
                      },
                      {
                        title: 'Варіантів',
                        key: 'options',
                        width: 100,
                        render: (_, row) => row.options.length,
                      },
                      ...(canEdit
                        ? [
                            {
                              title: 'Дії',
                              key: 'actions',
                              width: 80,
                              render: (_: unknown, row: TestQuestion) => (
                                <Flex justify="end">
                                  <Dropdown
                                    trigger={['click']}
                                    menu={{
                                      items: [
                                        {
                                          key: 'edit',
                                          icon: <EditOutlined />,
                                          label: 'Редагувати',
                                        },
                                        {
                                          key: 'delete',
                                          icon: <DeleteOutlined />,
                                          label: 'Видалити',
                                          danger: true,
                                        },
                                      ],
                                      onClick: ({ key }) => {
                                        if (key === 'edit') {
                                          setEditingQuestion(row);
                                          setQuestionOpen(true);
                                        }
                                        if (key === 'delete') {
                                          modal.confirm({
                                            title: 'Видалити питання?',
                                            okText: 'Видалити',
                                            okButtonProps: { danger: true },
                                            cancelText: 'Скасувати',
                                            onOk: async () => {
                                              try {
                                                await deleteQuestion({
                                                  testId,
                                                  questionId: row.id,
                                                }).unwrap();
                                                message.success('Питання видалено');
                                              } catch (err: unknown) {
                                                message.error(
                                                  getApiErrorMessage(
                                                    err,
                                                    'Не вдалося видалити',
                                                  ),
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
                                      icon={<EllipsisOutlined />}
                                      aria-label={`Дії для питання`}
                                    />
                                  </Dropdown>
                                </Flex>
                              ),
                            },
                          ]
                        : []),
                    ]}
                  />
                )}
              </Flex>
            ),
          },
          {
            key: 'results',
            label: 'Результати',
            children: (
              <Table
                rowKey="studentId"
                loading={resultsLoading}
                rowSelection={rowSelection}
                dataSource={resultsData?.results ?? []}
                pagination={{
                  pageSize: DEFAULT_TABLE_PAGE_SIZE,
                  showSizeChanger: false,
                }}
                locale={{ emptyText: 'Результатів ще немає' }}
                columns={[
                  {
                    title: 'Студент',
                    key: 'student',
                    render: (_, row) => {
                      const name = [row.lastName, row.firstName].filter(Boolean).join(' ');
                      if (name) return name;
                      return row.student
                        ? `${row.student.lastName} ${row.student.firstName}`
                        : row.studentId;
                    },
                  },
                  {
                    title: 'Результат',
                    key: 'result',
                    render: (_, row) => {
                      const score = row.result?.score ?? row.bestScorePercent;
                      const passing = row.result?.passingScore ?? row.passingScore;
                      if (score == null) return '—';
                      const passed = row.passed ?? (passing != null && score >= passing);
                      return (
                        <Tag color={TEST_RESULT_COLORS[passed ? 'PASSED' : 'FAILED']}>
                          {passed ? TEST_RESULT_LABELS.PASSED : TEST_RESULT_LABELS.FAILED} · {score}%
                        </Tag>
                      );
                    },
                  },
                  {
                    title: 'Спроб',
                    key: 'attempts',
                    render: (_, row) =>
                      `${row.attemptsUsed} / ${row.maxAttempts ?? row.attemptsUsed + (row.attemptsRemaining ?? row.attemptsLeft ?? 0)}`,
                  },
                  {
                    title: 'Остання спроба',
                    key: 'submitted',
                    render: (_, row) => {
                      const value = row.result?.submittedAt ?? row.lastCompletedAt;
                      return value ? new Date(value).toLocaleString('uk-UA') : '—';
                    },
                  },
                ]}
              />
            ),
          },
        ]}
      />

      {data.description ? <Paragraph type="secondary">{data.description}</Paragraph> : null}

      <QuestionEditorModal
        open={questionOpen}
        question={editingQuestion}
        isSending={isCreatingQuestion || isUpdatingQuestion}
        onClose={() => {
          setQuestionOpen(false);
          setEditingQuestion(null);
        }}
        onSubmit={(body) => void onSaveQuestion(body)}
      />
    </Flex>
  );
};
