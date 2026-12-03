import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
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
  const { data: lessonTest, isLoading, isError, refetch } = useGetLessonTestQuery(lessonId, {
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
      setAttempt({
        ...activeAttempt,
        questions: lessonTest.questions,
      });
      return;
    }
    try {
      const started = await startAttempt(lessonTest.id).unwrap();
      setAttempt(started);
      setAnswers({});
      setFinished(null);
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
    return (
      <Alert
        type="error"
        showIcon
        title="Тест недоступний"
        description="Опублікований тест для цього уроку не знайдено або немає доступу."
        action={
          <Button size="small" onClick={() => void refetch()}>
            Повторити
          </Button>
        }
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
          finished.result !== 'PASSED' && lessonTest.attemptsLeft > 0 ? (
            <Button key="retry" onClick={() => void onStart()}>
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
              <Alert type="warning" showIcon title="Пройдіть урок ще раз." />
            ) : null}
            {lessonTest.passed ? (
              <Alert type="success" showIcon title="Тест уже складено" />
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
    <Flex vertical gap={16}>
      <BreadcrumbBack />
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Title level={3} style={{ margin: 0 }}>
          {lessonTest.name}
        </Title>
        {secondsLeft != null ? (
          <Text type={secondsLeft < 60 ? 'danger' : undefined}>
            Залишилось: {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </Text>
        ) : null}
      </Flex>
      {secondsLeft != null && attempt.timeLimitMinutes ? (
        <Progress
          percent={Math.round((secondsLeft / (attempt.timeLimitMinutes * 60)) * 100)}
          showInfo={false}
          status={secondsLeft < 60 ? 'exception' : 'active'}
        />
      ) : null}

      {questions.map((question, index) => (
        <Card key={question.id} title={`${index + 1}. ${question.text}`}>
          {question.type === 'MULTIPLE_CHOICE' ? (
            <Checkbox.Group
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              value={answers[question.id] ?? []}
              options={question.options
                .slice()
                .sort((a, b) => a.position - b.position)
                .map((option) => ({ label: option.text, value: option.id }))}
              onChange={(value) =>
                setAnswers((prev) => ({ ...prev, [question.id]: value as string[] }))
              }
            />
          ) : (
            <Radio.Group
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              value={answers[question.id]?.[0]}
              options={question.options
                .slice()
                .sort((a, b) => a.position - b.position)
                .map((option) => ({ label: option.text, value: option.id }))}
              onChange={(event) =>
                setAnswers((prev) => ({ ...prev, [question.id]: [event.target.value] }))
              }
            />
          )}
        </Card>
      ))}

      <Button type="primary" loading={isSubmitting} onClick={() => void onSubmit()}>
        Завершити тест
      </Button>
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
