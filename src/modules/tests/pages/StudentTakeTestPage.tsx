import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Card,
  Flex,
  Progress,
  Radio,
  Result,
  Skeleton,
  Typography,
} from 'antd';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useExpireTestAttemptMutation,
  useGetLessonTestQuery,
  useGetTestAttemptQuery,
  useStartTestAttemptMutation,
  useSubmitTestAttemptMutation,
  type StudentLessonTest,
  type TestAttempt,
} from '@/store/api/endpoints/testsApi';

const { Title, Text } = Typography;

type AnswersState = Record<string, string[]>;

const remainingSeconds = (attempt: TestAttempt) => {
  if (!attempt.expiresAt) return null;
  return Math.max(0, Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000));
};

export const StudentTakeTestPage = () => {
  const { lessonId = '' } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const {
    data: lessonTest,
    isLoading,
    isError,
    error: lessonTestError,
    refetch,
  } = useGetLessonTestQuery(lessonId, {
    skip: !lessonId,
  });
  const [startAttempt, { isLoading: isStarting }] = useStartTestAttemptMutation();
  const [submitAttempt, { isLoading: isSubmitting }] = useSubmitTestAttemptMutation();
  const [expireAttempt] = useExpireTestAttemptMutation();
  const activeAttemptId = lessonTest?.activeAttemptId ?? null;
  const { data: activeAttempt } = useGetTestAttemptQuery(
    lessonTest && activeAttemptId
      ? { testId: lessonTest.id, attemptId: activeAttemptId }
      : activeAttemptId ?? '',
    { skip: !activeAttemptId || !lessonTest },
  );

  const [attempt, setAttempt] = useState<(TestAttempt & { questions?: StudentLessonTest['questions'] }) | null>(
    null,
  );
  const [answers, setAnswers] = useState<AnswersState>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [finished, setFinished] = useState<TestAttempt | null>(null);

  const questions = useMemo(() => {
    const list = attempt?.questions ?? lessonTest?.questions ?? [];
    return list.slice().sort((a, b) => a.position - b.position);
  }, [attempt?.questions, lessonTest?.questions]);

  useEffect(() => {
    if (!attempt?.expiresAt) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => setSecondsLeft(remainingSeconds(attempt));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [attempt]);

  useEffect(() => {
    if (secondsLeft !== 0 || !attempt || finished) return;
    void expireAttempt({ testId: attempt.testId, attemptId: attempt.id })
      .unwrap()
      .then((result) => {
        setFinished(result);
        message.warning('Час на тест вичерпано. Спробу зараховано.');
      })
      .catch(() => {
        // fallback submit with current answers
        void submitAttempt({
          testId: attempt.testId,
          attemptId: attempt.id,
          body: {
            answers: Object.entries(answers).map(([questionId, optionIds]) => ({
              questionId,
              optionIds,
            })),
          },
        })
          .unwrap()
          .then((result) => setFinished(result));
      });
  }, [secondsLeft, attempt, finished, expireAttempt, submitAttempt, answers, message]);

  useEffect(() => {
    if (!activeAttempt || attempt || finished) return;
    if (activeAttempt.status === 'IN_PROGRESS') {
      setAttempt({
        ...activeAttempt,
        questions: lessonTest?.questions,
      });
    }
  }, [activeAttempt, attempt, finished, lessonTest?.questions]);

  const onStart = async () => {
    if (!lessonTest) return;
    if (activeAttempt?.status === 'IN_PROGRESS') {
      setFinished(null);
      setAttempt({
        ...activeAttempt,
        questions: lessonTest.questions,
      });
      return;
    }
    try {
      const started = await startAttempt(lessonTest.id).unwrap();
      setFinished(null);
      setAttempt(started);
      setAnswers({});
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося розпочати тест'));
    }
  };

  const onSubmit = async () => {
    if (!attempt) return;
    const unanswered = questions.filter((question) => !(answers[question.id]?.length > 0));
    if (unanswered.length > 0) {
      message.warning('Дайте відповідь на всі питання');
      return;
    }
    try {
      const result = await submitAttempt({
        testId: attempt.testId,
        attemptId: attempt.id,
        body: {
          answers: Object.entries(answers).map(([questionId, optionIds]) => ({
            questionId,
            optionIds,
          })),
        },
      }).unwrap();
      setFinished(result);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося надіслати тест'));
    }
  };

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (isError || !lessonTest) {
    const status =
      typeof lessonTestError === 'object' &&
      lessonTestError !== null &&
      'status' in lessonTestError
        ? (lessonTestError as { status?: number }).status
        : undefined;
    const forbidden = status === 403;

    return (
      <Result
        status={forbidden ? 'warning' : 'error'}
        title={forbidden ? 'Тест уже недоступний для проходження' : 'Тест недоступний'}
        subTitle={
          forbidden
            ? 'Ймовірно, тест уже складено або спроби вичерпано. Результат можна переглянути в «Мої тести».'
            : getApiErrorMessage(
                lessonTestError,
                'Опублікований тест для цього уроку не знайдено або немає доступу.',
              )
        }
        extra={[
          <Button key="tests" type="primary" onClick={() => navigate('/student/tests')}>
            Мої тести
          </Button>,
          <Button key="theory" onClick={() => navigate('/student/theory')}>
            До курсу
          </Button>,
          <Button key="retry" onClick={() => void refetch()}>
            Повторити
          </Button>,
        ]}
      />
    );
  }

  if (finished) {
    return (
      <Result
        status={finished.result === 'PASSED' ? 'success' : 'warning'}
        title={finished.result === 'PASSED' ? 'Тест пройдено' : 'Тест не пройдено'}
        subTitle={
          <Flex vertical gap={4}>
            <Text>
              Спроба {finished.attemptNumber}: {finished.scorePercent ?? 0}%
              {finished.correctCount != null && finished.totalQuestions != null
                ? ` · правильних ${finished.correctCount}/${finished.totalQuestions}`
                : ''}
            </Text>
            {finished.status === 'EXPIRED' ? <Text type="secondary">Статус: час вичерпано</Text> : null}
          </Flex>
        }
        extra={[
          <Button key="theory" onClick={() => navigate('/student/theory')}>
            До курсу
          </Button>,
          <Button key="tests" type="primary" onClick={() => navigate('/student/tests')}>
            Мої тести
          </Button>,
          finished.result !== 'PASSED' &&
          finished.attemptNumber < (lessonTest.maxAttempts ?? 3) ? (
            <Button
              key="retry"
              type="default"
              loading={isStarting}
              onClick={() => void onStart()}
            >
              Нова спроба
            </Button>
          ) : null,
        ]}
      />
    );
  }

  if (!attempt) {
    return (
      <Flex vertical gap={16}>
        <BreadcrumbBack />
        <Card>
          <Flex vertical gap={12}>
            <Title level={3} style={{ margin: 0 }}>
              {lessonTest.name}
            </Title>
            {lessonTest.description ? <Text type="secondary">{lessonTest.description}</Text> : null}
            <Text>Прохідний бал: {lessonTest.passingScore}%</Text>
            <Text>
              Спроб використано: {lessonTest.attemptsUsed} / {lessonTest.maxAttempts}
              {` · залишилось ${lessonTest.attemptsLeft}`}
            </Text>
            {lessonTest.timeLimitMinutes ? (
              <Text>Ліміт часу: {lessonTest.timeLimitMinutes} хв</Text>
            ) : null}
            {lessonTest.requiresLessonRetry ? (
              <Alert
                type="warning"
                showIcon
                title="Пройдіть урок ще раз."
                description="Ліміт спроб вичерпано. Після повторного завершення уроку знову буде 3 спроби."
              />
            ) : null}
            {lessonTest.passed ? (
              <Alert type="success" showIcon title="Тест уже складено" />
            ) : null}
            {!lessonTest.canStart &&
            !lessonTest.activeAttemptId &&
            !lessonTest.passed &&
            !lessonTest.requiresLessonRetry ? (
              <Alert
                type="info"
                showIcon
                title="Тест зараз недоступний"
                description={
                  lessonTest.unavailableReason === 'IN_PROGRESS'
                    ? 'Є незавершена спроба — продовжіть її.'
                    : lessonTest.unavailableReason === 'TEST_UNAVAILABLE'
                      ? 'Спершу завершіть попередній урок: складіть його тест або позначте урок пройденим.'
                      : 'Перевірте, що попередні уроки пройдені, а цей урок відкритий у курсі.'
                }
              />
            ) : null}
            <Flex gap={8} wrap>
              <Button
                type="primary"
                loading={isStarting}
                disabled={!lessonTest.canStart && !lessonTest.activeAttemptId}
                onClick={() => void onStart()}
              >
                {lessonTest.activeAttemptId ? 'Продовжити спробу' : 'Почати тест'}
              </Button>
              <Link to="/student/theory">
                <Button>Назад до курсу</Button>
              </Link>
            </Flex>
          </Flex>
        </Card>
      </Flex>
    );
  }

  return (
    <Flex vertical gap={16} style={{ paddingBottom: 32 }}>
      <BreadcrumbBack />
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Title level={3} style={{ margin: 0 }}>
          {lessonTest.name}
        </Title>
        <Text type="secondary">
          Питання: {questions.length}
          {secondsLeft != null
            ? ` · залишилось ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
            : ''}
        </Text>
      </Flex>
      {secondsLeft != null && attempt.timeLimitMinutes ? (
        <Progress
          percent={Math.round((secondsLeft / (attempt.timeLimitMinutes * 60)) * 100)}
          showInfo={false}
          status={secondsLeft < 60 ? 'exception' : 'active'}
        />
      ) : null}

      {questions.map((question, index) => (
        <Card
          key={question.id}
          styles={{
            header: {
              whiteSpace: 'normal',
              height: 'auto',
              minHeight: 56,
              alignItems: 'flex-start',
              paddingBlock: 12,
            },
            title: {
              whiteSpace: 'normal',
              overflow: 'visible',
              textOverflow: 'unset',
            },
          }}
          title={
            <Text strong style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
              {index + 1}. {question.text}
            </Text>
          }
        >
          <Radio.Group
            style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}
            value={answers[question.id]?.[0]}
            options={question.options
              .slice()
              .sort((a, b) => a.position - b.position)
              .map((option) => ({
                label: (
                  <Text style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
                    {option.text}
                  </Text>
                ),
                value: option.id,
              }))}
            onChange={(event) =>
              setAnswers((prev) => ({ ...prev, [question.id]: [event.target.value] }))
            }
          />
        </Card>
      ))}

      <Flex>
        <Button type="primary" loading={isSubmitting} onClick={() => void onSubmit()}>
          Завершити тест
        </Button>
      </Flex>
    </Flex>
  );
};

const BreadcrumbBack = () => (
  <Link to="/student/tests">
    <Button type="link" style={{ paddingInline: 0 }}>
      ← До тестів
    </Button>
  </Link>
);
