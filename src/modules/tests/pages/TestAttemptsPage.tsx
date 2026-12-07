import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Dropdown, Flex, Pagination, Select, Table, Tag, Typography } from 'antd';
import { EllipsisOutlined, EyeOutlined } from '@ant-design/icons';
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
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useGetTestAttemptsQuery,
  type AttemptStatus,
  type TestAttempt,
  type TestResult,
} from '@/store/api/endpoints/testsApi';

const { Title, Text } = Typography;

const looksLikeId = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());

const studentName = (row: TestAttempt) => {
  const flat = [row.lastName, row.firstName].filter(Boolean).join(' ').trim();
  if (flat && !looksLikeId(flat)) return flat;
  if (row.student) {
    const nested = `${row.student.lastName} ${row.student.firstName}`.trim();
    if (nested && !looksLikeId(nested)) return nested;
  }
  return 'Студент';
};

interface TestAttemptsPageProps {
  listPath?: string;
}

export const TestAttemptsPage = ({ listPath = '/admin/tests' }: TestAttemptsPageProps) => {
  const navigate = useNavigate();
  const { rowSelection } = useTableSelection();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<AttemptStatus>();
  const [result, setResult] = useState<TestResult>();
  const { data, isLoading, isFetching, error } = useGetTestAttemptsQuery({
    page,
    limit: DEFAULT_TABLE_PAGE_SIZE,
    status,
    result,
  });

  const attempts = data?.attempts ?? [];

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Спроби студентів
          </Title>
          <Text type="secondary">Усі проходження теоретичних тестів вашої автошколи.</Text>
        </Flex>
        <Link to={listPath}>
          <Button>До тестів</Button>
        </Link>
      </Flex>

      {error ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити спроби"
          description={getApiErrorMessage(error, 'Недостатньо прав або список порожній')}
        />
      ) : null}

      <Flex gap={12} wrap>
        <Select
          allowClear
          placeholder="Статус спроби"
          style={{ minWidth: 180 }}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={(Object.keys(ATTEMPT_STATUS_LABELS) as AttemptStatus[]).map((value) => ({
            value,
            label: ATTEMPT_STATUS_LABELS[value],
          }))}
        />
        <Select
          allowClear
          placeholder="Результат"
          style={{ minWidth: 160 }}
          value={result}
          onChange={(value) => {
            setResult(value);
            setPage(1);
          }}
          options={(Object.keys(TEST_RESULT_LABELS) as TestResult[]).map((value) => ({
            value,
            label: TEST_RESULT_LABELS[value],
          }))}
        />
      </Flex>

      <Table
        rowKey="id"
        rowSelection={rowSelection}
        loading={isLoading || isFetching}
        dataSource={attempts}
        locale={{ emptyText: 'Спроб ще немає' }}
        pagination={false}
        columns={[
          {
            title: 'Студент',
            key: 'student',
            render: (_, row) => studentName(row),
          },
          {
            title: 'Тест',
            key: 'test',
            render: (_, row) => row.testName ?? row.testId,
          },
          {
            title: 'Група',
            dataIndex: 'groupName',
            render: (value?: string | null) => value || '—',
          },
          {
            title: 'Спроба',
            dataIndex: 'attemptNumber',
          },
          {
            title: 'Статус',
            dataIndex: 'status',
            render: (value: AttemptStatus) => (
              <Tag color={ATTEMPT_STATUS_COLORS[value]}>{ATTEMPT_STATUS_LABELS[value]}</Tag>
            ),
          },
          {
            title: 'Результат',
            key: 'result',
            render: (_, row) =>
              row.result ? (
                <Tag color={TEST_RESULT_COLORS[row.result]}>
                  {TEST_RESULT_LABELS[row.result]}
                  {row.scorePercent != null ? ` · ${row.scorePercent}%` : ''}
                </Tag>
              ) : (
                '—'
              ),
          },
          {
            title: 'Дії',
            key: 'actions',
            width: 80,
            render: (_, row) => (
              <Flex justify="end">
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [{ key: 'open', icon: <EyeOutlined />, label: 'Відкрити' }],
                    onClick: ({ key }) => {
                      if (key === 'open') navigate(`${listPath}/attempts/${row.id}`);
                    },
                  }}
                >
                  <Button
                    type="text"
                    icon={<EllipsisOutlined />}
                    aria-label={`Дії для ${studentName(row)}`}
                  />
                </Dropdown>
              </Flex>
            ),
          },
        ]}
      />
      <Pagination
        current={page}
        pageSize={DEFAULT_TABLE_PAGE_SIZE}
        total={data?.pagination?.total ?? attempts.length}
        onChange={setPage}
        showSizeChanger={false}
      />
    </Flex>
  );
};
