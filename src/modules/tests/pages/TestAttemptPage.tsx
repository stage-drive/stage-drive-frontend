import { Link, useParams } from 'react-router-dom';
import { Alert, Breadcrumb, Button, Card, Flex, Skeleton, Tag, Typography } from 'antd';
import {
  ATTEMPT_STATUS_COLORS,
  ATTEMPT_STATUS_LABELS,
  QUESTION_TYPE_LABELS,
  TEST_RESULT_COLORS,
  TEST_RESULT_LABELS,
} from '@/modules/tests/constants';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetTestAttemptQuery } from '@/store/api/endpoints/testsApi';

const { Title, Text, Paragraph } = Typography;

interface TestAttemptPageProps {
  listPath?: string;
}

export const TestAttemptPage = ({ listPath = '/admin/tests/attempts' }: TestAttemptPageProps) => {
  const { attemptId = '' } = useParams<{ attemptId: string }>();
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

  const studentName =
    [data.lastName, data.firstName].filter(Boolean).join(' ') ||
    (data.student ? `${data.student.lastName} ${data.student.firstName}` : data.studentId);
  const selectedByQuestion = new Map(
    (data.answers ?? []).map((answer) => [answer.questionId, new Set(answer.optionIds)]),
  );
  const questions = (data.questions ?? []).slice().sort((left, right) => left.position - right.position);

  return (
    <Flex vertical gap={16}>
      <Breadcrumb
        items={[
          { title: <Link to={listPath}>Спроби</Link> },
          { title: studentName },
        ]}
      />
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            {data.testName ?? 'Спроба тесту'}
          </Title>
          <Text type="secondary">
            {studentName}
            {data.groupName ? ` · ${data.groupName}` : ''} · спроба {data.attemptNumber}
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
                      <Flex key={option.id} gap={8} align="center">
                        <Tag color={isSelected ? 'blue' : 'default'}>
                          {isSelected ? 'Відповідь' : 'Варіант'}
                        </Tag>
                        {option.isCorrect ? <Tag color="green">Правильно</Tag> : null}
                        <Paragraph style={{ margin: 0 }}>{option.text}</Paragraph>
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
