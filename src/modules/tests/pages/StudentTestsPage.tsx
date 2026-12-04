import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Empty, Flex, Skeleton, Table, Tag, Typography } from 'antd';
import {
  ATTEMPT_STATUS_COLORS,
  ATTEMPT_STATUS_LABELS,
  TEST_RESULT_COLORS,
  TEST_RESULT_LABELS,
} from '@/modules/tests/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import {
  useGetCurrentTestsQuery,
  useGetMyTestAttemptsQuery,
  publicationStatusOf,
} from '@/store/api/endpoints/testsApi';
import {
  resolveStudentGroupId,
  useGetMyStudentProfileQuery,
} from '@/store/api/endpoints/studentsApi';
import { useGetStudentDashboardQuery } from '@/store/api/endpoints/dashboardApi';

const { Title, Text } = Typography;

export const StudentTestsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const focusTestId = searchParams.get('test');
  const { rowSelection } = useTableSelection();
  const { data: card, isLoading: profileLoading } = useGetMyStudentProfileQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { data: dashboard } = useGetStudentDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const groupId =
    resolveStudentGroupId(card?.student) ?? dashboard?.groups[0]?.id ?? undefined;
  const {
    data: currentTests,
    isLoading: testsLoading,
    isError: testsError,
  } = useGetCurrentTestsQuery(undefined, { skip: !groupId });
  const { data: attemptsData, isLoading: attemptsLoading, isError } = useGetMyTestAttemptsQuery();

  const publishedTests = (currentTests?.tests ?? []).filter(
    (test) => publicationStatusOf(test) === 'PUBLISHED',
  );
  const focusedTest = publishedTests.find((test) => test.id === focusTestId) ?? null;

  useEffect(() => {
    if (focusedTest?.lessonId) {
      navigate(`/student/theory/lessons/${focusedTest.lessonId}/test`, { replace: true });
    }
  }, [focusedTest, navigate]);

  if (profileLoading || (groupId && testsLoading)) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 5 }} />
      </Card>
    );
  }

  if (!groupId) {
    return (
      <Flex vertical gap={16}>
        <Title level={3} style={{ margin: 0 }}>
          Тести
        </Title>
        <Alert
          type="info"
          showIcon
          title="Вас ще не додано до навчальної групи."
          description="Тести відкриються після зарахування в групу з призначеним і опублікованим курсом."
        />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={16}>
      <Title level={3} style={{ margin: 0 }}>
        Тести
      </Title>
      <Text type="secondary">
        Тести належать урокам теорії. Наступний урок відкриється лише після того, як ви складете тест.
      </Text>
      {focusTestId && !focusedTest && !testsError ? (
        <Alert type="info" showIcon title="Тест зі сповіщення зараз недоступний у вашому курсі" />
      ) : null}

      <Card title="Доступні тести">
        {testsError ? (
          <Alert type="error" showIcon title="Не вдалося завантажити тести курсу" />
        ) : publishedTests.length === 0 ? (
          <Empty description="Немає опублікованих тестів для вашого курсу" />
        ) : (
          <Flex vertical gap={12}>
            {publishedTests.map((test) => (
              <Card
                key={test.id}
                size="small"
                style={
                  test.id === focusTestId
                    ? { borderColor: 'var(--ant-color-primary)' }
                    : undefined
                }
                title={
                  test.lesson
                    ? `${test.lesson.chapterTitle ? `${test.lesson.chapterTitle} → ` : ''}${test.lesson.title}`
                    : test.name
                }
              >
                <Flex align="center" justify="space-between" gap={12} wrap>
                  <div>
                    <Text strong>{test.name}</Text>
                    <div>
                      <Text type="secondary">
                        Прохідний бал {test.passingScore}%
                        {test.maxAttempts ? ` · до ${test.maxAttempts} спроб` : ''}
                      </Text>
                    </div>
                  </div>
                  <Link to={`/student/theory/lessons/${test.lessonId}/test`}>
                    <Button type="primary">Пройти тест</Button>
                  </Link>
                </Flex>
              </Card>
            ))}
          </Flex>
        )}
      </Card>

      <Card title="Історія спроб">
        {isError ? (
          <Alert type="error" showIcon title="Не вдалося завантажити історію спроб" />
        ) : (
          <Table
            rowKey="id"
            loading={attemptsLoading}
            rowSelection={rowSelection}
            dataSource={attemptsData?.attempts ?? []}
            pagination={{
              pageSize: DEFAULT_TABLE_PAGE_SIZE,
              showSizeChanger: false,
            }}
            locale={{ emptyText: 'Спроб ще немає' }}
            columns={[
              {
                title: 'Тест',
                key: 'test',
                render: (_, row) => row.testName ?? row.testId,
              },
              { title: 'Спроба', dataIndex: 'attemptNumber', width: 90 },
              {
                title: 'Статус',
                dataIndex: 'status',
                render: (value: keyof typeof ATTEMPT_STATUS_LABELS) => (
                  <Tag color={ATTEMPT_STATUS_COLORS[value]}>{ATTEMPT_STATUS_LABELS[value]}</Tag>
                ),
              },
              {
                title: 'Результат',
                dataIndex: 'result',
                render: (value?: keyof typeof TEST_RESULT_LABELS | null) =>
                  value ? (
                    <Tag color={TEST_RESULT_COLORS[value]}>{TEST_RESULT_LABELS[value]}</Tag>
                  ) : (
                    '—'
                  ),
              },
              {
                title: 'Бал',
                key: 'score',
                render: (_, row) => (row.scorePercent != null ? `${row.scorePercent}%` : '—'),
              },
              {
                title: 'Дата',
                dataIndex: 'completedAt',
                render: (value?: string | null) =>
                  value ? new Date(value).toLocaleString('uk-UA') : '—',
              },
            ]}
          />
        )}
      </Card>
    </Flex>
  );
};
