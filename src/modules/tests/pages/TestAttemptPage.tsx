import { Link, useParams } from 'react-router-dom';
import { Alert, Breadcrumb, Button, Card, Flex, Grid, Skeleton, Tag, Typography } from 'antd';
import {
  ATTEMPT_STATUS_COLORS,
  ATTEMPT_STATUS_LABELS,
  QUESTION_TYPE_LABELS,
  TEST_RESULT_COLORS,
  TEST_RESULT_LABELS,
} from '@/modules/tests/constants';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetMeQuery } from '@/store/api/endpoints/authApi';
import { useGetTestAttemptQuery, type TestAttempt } from '@/store/api/endpoints/testsApi';

const { Title, Text, Paragraph } = Typography;

interface TestAttemptPageProps {
  listPath?: string;
}

const looksLikeId = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());

const resolveDisplayName = (
  data: TestAttempt,
  fallbackName?: string | null,
): string | null => {
  const flat = [data.lastName, data.firstName].filter(Boolean).join(' ').trim();
  if (flat && !looksLikeId(flat)) return flat;

  if (data.student) {
    const nested = `${data.student.lastName} ${data.student.firstName}`.trim();
    if (nested && !looksLikeId(nested)) return nested;
  }

  if (fallbackName?.trim() && !looksLikeId(fallbackName)) return fallbackName.trim();
  return null;
};

export const TestAttemptPage = ({ listPath = '/admin/tests/attempts' }: TestAttemptPageProps) => {
  const { attemptId = '' } = useParams<{ attemptId: string }>();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const isStudentView = listPath.startsWith('/student');
  const { data: me } = useGetMeQuery(undefined, { skip: !isStudentView });
  const { data, isLoading, isError, error, refetch } = useGetTestAttemptQuery(attemptId, {
    skip: !attemptId,
  });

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
        title="Не вдалося завантажити спробу"
        description={getApiErrorMessage(error, 'Спроба недоступна')}
        action={
          <Link to={listPath}>
            <span>До списку</span>
          </Link>
        }
      />
    );
  }

  const meName = me ? `${me.lastName} ${me.firstName}`.trim() : null;
  const personName = resolveDisplayName(
    data,
    isStudentView && me && (!data.studentId || data.studentId === me.id) ? meName : null,
  );
  const testTitle = data.testName?.trim() || 'Спроба тесту';
  const breadcrumbLeaf = isStudentView
    ? `Спроба ${data.attemptNumber}`
    : personName ?? `Спроба ${data.attemptNumber}`;
  const listLabel = isStudentView ? 'Мої тести' : 'Спроби';

  const subtitleParts = [
    !isStudentView ? personName : null,
    data.groupName || null,
    `спроба ${data.attemptNumber}`,
  ].filter(Boolean);

  const selectedByQuestion = new Map(
    (data.answers ?? []).map((answer) => [answer.questionId, new Set(answer.optionIds)]),
  );
  const questions = (data.questions ?? []).slice().sort((left, right) => left.position - right.position);

  return (
    <Flex vertical gap={16} style={{ width: '100%', minWidth: 0 }}>
      <Breadcrumb
        items={[
          { title: <Link to={listPath}>{listLabel}</Link> },
          { title: breadcrumbLeaf },
        ]}
      />
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4} style={{ minWidth: 0, flex: 1 }}>
          <Title
            level={isMobile ? 4 : 3}
            style={{
              margin: 0,
              wordBreak: 'normal',
              overflowWrap: 'break-word',
            }}
          >
            {testTitle}
          </Title>
          <Text type="secondary" style={{ wordBreak: 'break-word' }}>
            {subtitleParts.join(' · ')}
          </Text>
        </Flex>
        <Flex gap={8} wrap>
          <Tag color={ATTEMPT_STATUS_COLORS[data.status]}>
            {ATTEMPT_STATUS_LABELS[data.status]}
          </Tag>
          {data.result ? (
            <Tag color={TEST_RESULT_COLORS[data.result]}>
              {TEST_RESULT_LABELS[data.result]}
              {data.scorePercent != null ? ` · ${data.scorePercent}%` : ''}
            </Tag>
          ) : null}
        </Flex>
      </Flex>

      {questions.length === 0 ? (
        <Card>
          <Text type="secondary">Питання цієї спроби ще не повернулися. </Text>
          <Button type="link" onClick={() => void refetch()}>
            Оновити
          </Button>
        </Card>
      ) : (
        questions.map((question, index) => {
          const selected = selectedByQuestion.get(question.id) ?? new Set<string>();
          return (
            <Card
              key={question.id}
              size="small"
              title={`${index + 1}. ${question.text}`}
              extra={<Tag>{QUESTION_TYPE_LABELS[question.type]}</Tag>}
            >
              <Flex vertical gap={8}>
                {question.options
                  .slice()
                  .sort((left, right) => left.position - right.position)
                  .map((option) => {
                    const isSelected = Boolean(option.selected) || selected.has(option.id);
                    return (
                      <Flex key={option.id} gap={8} align="flex-start" wrap>
                        <Tag color={isSelected ? 'blue' : 'default'} style={{ marginInlineEnd: 0 }}>
                          {isSelected ? 'Відповідь' : 'Варіант'}
                        </Tag>
                        {option.isCorrect ? (
                          <Tag color="green" style={{ marginInlineEnd: 0 }}>
                            Правильно
                          </Tag>
                        ) : null}
                        <Paragraph style={{ margin: 0, flex: 1, minWidth: 0 }}>
                          {option.text}
                        </Paragraph>
                      </Flex>
                    );
                  })}
              </Flex>
            </Card>
          );
        })
      )}
    </Flex>
  );
};
