import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Flex, Skeleton, Table, Tabs, Tag, Typography } from 'antd';
import {
  ATTEMPT_STATUS_COLORS,
  ATTEMPT_STATUS_LABELS,
  TEST_RESULT_COLORS,
  TEST_RESULT_LABELS,
} from '@/modules/tests/constants';
import {
  useGetMyTestAttemptsQuery,
  type TestAttempt,
} from '@/store/api/endpoints/testsApi';
import {
  resolveStudentGroupId,
  useGetMyStudentProfileQuery,
} from '@/store/api/endpoints/studentsApi';
import { useGetStudentDashboardQuery } from '@/store/api/endpoints/dashboardApi';

const { Title, Text } = Typography;

type MyTestRow = {
  testId: string;
  testName: string;
  lessonId?: string;
  lastAttemptId?: string;
  attemptsCount: number;
  bestScorePercent: number | null;
  lastResult: TestAttempt['result'];
  lastStatus: TestAttempt['status'];
  passed: boolean;
  lastCompletedAt?: string | null;
};

const formatDateTime = (value?: string | null) =>
  value ? new Date(value).toLocaleString('uk-UA') : '—';

type TestsTabKey = 'tests' | 'history';

const resolveTab = (value: string | null): TestsTabKey =>
  value === 'history' ? 'history' : 'tests';

export const StudentTestsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusTestId = searchParams.get('test');
  const activeTab = resolveTab(searchParams.get('tab'));
  const setActiveTab = (key: string) => {
    const next = new URLSearchParams(searchParams);
    if (key === 'tests') next.delete('tab');
    else next.set('tab', key);
    setSearchParams(next, { replace: true });
  };
  const { data: card, isLoading: profileLoading } = useGetMyStudentProfileQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { data: dashboard } = useGetStudentDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const groupId =
    resolveStudentGroupId(card?.student) ?? dashboard?.groups[0]?.id ?? undefined;
  const { data: attemptsData, isLoading: attemptsLoading, isError } = useGetMyTestAttemptsQuery();

  const myTests = useMemo(() => {
    const attempts = attemptsData?.attempts ?? [];
    const byTest = new Map<string, MyTestRow>();

    for (const attempt of attempts) {
      const existing = byTest.get(attempt.testId);
      const score = attempt.scorePercent ?? null;
      const passed = attempt.result === 'PASSED' || existing?.passed === true;
      const bestScorePercent =
        score == null
          ? (existing?.bestScorePercent ?? null)
          : Math.max(existing?.bestScorePercent ?? score, score);
      const completedAt = attempt.completedAt ?? attempt.submittedAt ?? null;

      if (!existing) {
        byTest.set(attempt.testId, {
          testId: attempt.testId,
          testName: attempt.testName ?? attempt.testId,
          lessonId: attempt.lessonId,
          lastAttemptId: attempt.id,
          attemptsCount: 1,
          bestScorePercent,
          lastResult: attempt.result,
          lastStatus: attempt.status,
          passed,
          lastCompletedAt: completedAt,
        });
        continue;
      }

      existing.attemptsCount += 1;
      existing.bestScorePercent = bestScorePercent;
      existing.passed = passed;
      existing.lastResult = attempt.result ?? existing.lastResult;
      existing.lastStatus = attempt.status;
      const prevCompleted = existing.lastCompletedAt
        ? new Date(existing.lastCompletedAt).getTime()
        : 0;
      const nextCompleted = completedAt ? new Date(completedAt).getTime() : 0;
      if (nextCompleted >= prevCompleted) {
        if (completedAt) existing.lastCompletedAt = completedAt;
        existing.lastAttemptId = attempt.id;
      }
      if (attempt.lessonId) existing.lessonId = attempt.lessonId;
      if (attempt.testName) existing.testName = attempt.testName;
    }

    return [...byTest.values()].sort((left, right) => {
      const leftTime = left.lastCompletedAt ? new Date(left.lastCompletedAt).getTime() : 0;
      const rightTime = right.lastCompletedAt ? new Date(right.lastCompletedAt).getTime() : 0;
      return rightTime - leftTime;
    });
  }, [attemptsData?.attempts]);

  const stats = useMemo(() => {
    const passed = myTests.filter((t) => t.passed).length;
    return {
      total: myTests.length,
      passed,
      failed: myTests.length - passed,
      attempts: attemptsData?.attempts?.length ?? 0,
    };
  }, [myTests, attemptsData?.attempts]);

  const focusedTest = myTests.find((test) => test.testId === focusTestId) ?? null;

  useEffect(() => {
    if (!focusedTest) return;
    // Складений тест: бекенд на lessons/:id/test дає 403 — відкриваємо результат спроби.
    if (focusedTest.passed && focusedTest.lastAttemptId) {
      navigate(`/student/tests/attempts/${focusedTest.lastAttemptId}`, { replace: true });
      return;
    }
    if (!focusedTest.passed && focusedTest.lessonId) {
      navigate(`/student/theory/lessons/${focusedTest.lessonId}/test`, { replace: true });
    }
  }, [
    focusedTest,
    focusedTest?.passed,
    focusedTest?.lastAttemptId,
    focusedTest?.lessonId,
    navigate,
  ]);

  if (profileLoading || attemptsLoading) {
    return (
      <Card size="small">
        <Skeleton active paragraph={{ rows: 4 }} />
      </Card>
    );
  }

  if (!groupId) {
    return (
      <Flex vertical gap={12}>
        <Title level={3} style={{ margin: 0 }}>
          Мої тести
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
    <Flex vertical gap={12}>
      <Flex align="baseline" justify="space-between" gap={12} wrap>
        <Flex vertical gap={2}>
          <Title level={3} style={{ margin: 0 }}>
            Мої тести
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Лише пройдені вами тести · нові — з теоретичного курсу
          </Text>
        </Flex>
        {stats.total > 0 ? (
          <Flex gap={8} wrap>
            <Tag>{stats.total} тестів</Tag>
            <Tag color="success">{stats.passed} складено</Tag>
            {stats.failed > 0 ? <Tag color="warning">{stats.failed} не складено</Tag> : null}
            <Tag>{stats.attempts} спроб</Tag>
          </Flex>
        ) : null}
      </Flex>

      {focusTestId && !focusedTest && !isError ? (
        <Alert type="info" showIcon title="Тест зі сповіщення ще не з’являвся у ваших спробах" />
      ) : null}

      {isError ? (
        <Alert type="error" showIcon title="Не вдалося завантажити ваші тести" />
      ) : (
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'tests',
              label: `За тестами${stats.total ? ` (${stats.total})` : ''}`,
              children: (
                <Table<MyTestRow>
                  rowKey="testId"
                  size="small"
                  dataSource={myTests}
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: false,
                    size: 'small',
                    showTotal: (total) => `${total} тестів`,
                  }}
                  locale={{ emptyText: 'Ви ще не проходили жодного тесту' }}
                  onRow={(row) => ({
                    style:
                      row.testId === focusTestId
                        ? { background: 'var(--ant-color-primary-bg)' }
                        : undefined,
                  })}
                  columns={[
                    {
                      title: 'Тест',
                      dataIndex: 'testName',
                      ellipsis: true,
                    },
                    {
                      title: 'Статус',
                      dataIndex: 'passed',
                      render: (passed: boolean) =>
                        passed ? (
                          <Tag color="success" style={{ marginInlineEnd: 0 }}>
                            Складено
                          </Tag>
                        ) : (
                          <Tag color="warning" style={{ marginInlineEnd: 0 }}>
                            Не складено
                          </Tag>
                        ),
                    },
                    {
                      title: 'Спроб',
                      dataIndex: 'attemptsCount',
                      width: 64,
                      align: 'center',
                      responsive: ['sm'],
                    },
                    {
                      title: 'Кращий бал',
                      dataIndex: 'bestScorePercent',
                      width: 88,
                      align: 'center',
                      responsive: ['md'],
                      render: (value: number | null) =>
                        value != null ? `${value}%` : '—',
                    },
                    {
                      title: 'Остання спроба',
                      dataIndex: 'lastCompletedAt',
                      responsive: ['md'],
                      render: (value?: string | null) => formatDateTime(value),
                    },
                    {
                      title: '',
                      key: 'action',
                      width: 88,
                      align: 'right',
                      render: (_, row) => {
                        if (row.passed && row.lastAttemptId) {
                          return (
                            <Link to={`/student/tests/attempts/${row.lastAttemptId}`}>
                              <Button type="link" size="small" style={{ paddingInline: 0 }}>
                                Результат
                              </Button>
                            </Link>
                          );
                        }
                        if (row.lessonId) {
                          return (
                            <Link to={`/student/theory/lessons/${row.lessonId}/test`}>
                              <Button type="link" size="small" style={{ paddingInline: 0 }}>
                                Продовжити
                              </Button>
                            </Link>
                          );
                        }
                        return null;
                      },
                    },
                  ]}
                />
              ),
            },
            {
              key: 'history',
              label: `Історія спроб${stats.attempts ? ` (${stats.attempts})` : ''}`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  dataSource={attemptsData?.attempts ?? []}
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: false,
                    size: 'small',
                    showTotal: (total) => `${total} спроб`,
                  }}
                  locale={{ emptyText: 'Спроб ще немає' }}
                  columns={[
                    {
                      title: 'Тест',
                      key: 'test',
                      ellipsis: true,
                      render: (_, row) => row.testName ?? row.testId,
                    },
                    {
                      title: '№',
                      dataIndex: 'attemptNumber',
                      width: 40,
                      align: 'center',
                      responsive: ['sm'],
                    },
                    {
                      title: 'Статус',
                      dataIndex: 'status',
                      responsive: ['md'],
                      render: (value: keyof typeof ATTEMPT_STATUS_LABELS) => (
                        <Tag
                          color={ATTEMPT_STATUS_COLORS[value]}
                          style={{ marginInlineEnd: 0 }}
                        >
                          {ATTEMPT_STATUS_LABELS[value]}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Результат',
                      dataIndex: 'result',
                      render: (value?: keyof typeof TEST_RESULT_LABELS | null) =>
                        value ? (
                          <Tag
                            color={TEST_RESULT_COLORS[value]}
                            style={{ marginInlineEnd: 0 }}
                          >
                            {TEST_RESULT_LABELS[value]}
                          </Tag>
                        ) : (
                          '—'
                        ),
                    },
                    {
                      title: 'Бал',
                      key: 'score',
                      width: 56,
                      align: 'center',
                      render: (_, row) =>
                        row.scorePercent != null ? `${row.scorePercent}%` : '—',
                    },
                    {
                      title: 'Дата',
                      key: 'date',
                      responsive: ['sm'],
                      render: (_, row) =>
                        formatDateTime(
                          row.submittedAt ?? row.completedAt ?? row.startedAt,
                        ),
                    },
                    {
                      title: '',
                      key: 'action',
                      width: 80,
                      align: 'right',
                      render: (_, row: TestAttempt) => (
                        <Link to={`/student/tests/attempts/${row.id}`}>
                          <Button type="link" size="small" style={{ paddingInline: 0 }}>
                            Відкрити
                          </Button>
                        </Link>
                      ),
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      )}
    </Flex>
  );
};
