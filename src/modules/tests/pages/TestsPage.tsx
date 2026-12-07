import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Dropdown,
  Flex,
  Grid,
  Input,
  List,
  Pagination,
  Select,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { TableColumnsType } from 'antd';
import {
  CloudUploadOutlined,
  EditOutlined,
  EllipsisOutlined,
  EyeOutlined,
  PlusOutlined,
  StopOutlined,
} from '@ant-design/icons';
import {
  CreateTestModal,
  type CreateTestSubmitValues,
} from '@/modules/tests/components/CreateTestModal';
import { LessonName } from '@/modules/tests/components/LessonName';
import { TEST_STATUS_COLORS, TEST_STATUS_LABELS } from '@/modules/tests/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetCoursesQuery } from '@/store/api/endpoints/coursesApi';
import {
  useArchiveTestMutation,
  useCreateTestMutation,
  useGetTestsQuery,
  usePublishTestMutation,
  useUnpublishTestMutation,
  publicationStatusOf,
  type TestStatus,
  type TheoryTest,
} from '@/store/api/endpoints/testsApi';

const { Title, Text } = Typography;

interface TestsPageProps {
  mode?: 'manage' | 'view';
  cardPathPrefix?: string;
}

export const TestsPage = ({
  mode = 'manage',
  cardPathPrefix = '/admin/tests',
}: TestsPageProps) => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TestStatus>();
  const [page, setPage] = useState(1);
  const teacherScope = cardPathPrefix.startsWith('/teacher');
  const canManage = mode === 'manage' && !teacherScope;

  const adminTests = useGetTestsQuery({
    publicationStatus: status,
  });
  const { data, isLoading, isFetching, error } = adminTests;

  const { data: coursesData } = useGetCoursesQuery(undefined, {
    skip: !canManage,
  });

  const [createTest, { isLoading: isCreating }] = useCreateTestMutation();
  const [publishTest] = usePublishTestMutation();
  const [unpublishTest] = useUnpublishTestMutation();
  const [archiveTest] = useArchiveTestMutation();

  const tests = (data?.tests ?? []).filter((test) => {
    const publicationStatus = publicationStatusOf(test);
    if (!status && publicationStatus === 'ARCHIVED') return false;
    if (search && !test.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  const onCreate = async (body: CreateTestSubmitValues) => {
    try {
      const test = await createTest({
        name: body.name,
        description: body.description?.trim() || undefined,
        lessonId: body.lessonId,
        courseId: body.courseId,
        passingScore: body.passingScore,
        maxAttempts: body.maxAttempts,
        ...(body.timeLimitMinutes ? { timeLimitMinutes: body.timeLimitMinutes } : {}),
      }).unwrap();
      message.success('Тест створено');
      setIsOpen(false);
      navigate(`${cardPathPrefix}/${test.id}`);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося створити тест'));
    }
  };

  const onPublish = async (test: TheoryTest) => {
    try {
      await publishTest(test.id).unwrap();
      message.success('Тест опубліковано');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося опублікувати тест'));
    }
  };

  const onUnpublish = async (test: TheoryTest) => {
    try {
      await unpublishTest(test.id).unwrap();
      message.success('Тест знято з публікації');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося зняти тест з публікації'));
    }
  };

  const onArchive = async (test: TheoryTest) => {
    try {
      await archiveTest(test.id).unwrap();
      message.success('Тест архівовано');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося архівувати тест'));
    }
  };

  const pageTests = tests.slice((page - 1) * DEFAULT_TABLE_PAGE_SIZE, page * DEFAULT_TABLE_PAGE_SIZE);

  const openActions = (row: TheoryTest) => (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          {
            key: 'open',
            icon: canManage ? <EditOutlined /> : <EyeOutlined />,
            label: canManage ? 'Редагувати' : 'Переглянути',
          },
          ...(canManage && publicationStatusOf(row) === 'DRAFT'
            ? [{ key: 'publish', icon: <CloudUploadOutlined />, label: 'Опублікувати' }]
            : []),
          ...(canManage && publicationStatusOf(row) === 'PUBLISHED'
            ? [{ key: 'unpublish', icon: <StopOutlined />, label: 'Зняти з публікації' }]
            : []),
          ...(canManage && publicationStatusOf(row) !== 'ARCHIVED'
            ? [{ key: 'archive', icon: <StopOutlined />, label: 'Архівувати' }]
            : []),
        ],
        onClick: ({ key }) => {
          if (key === 'open') navigate(`${cardPathPrefix}/${row.id}`);
          if (key === 'publish') void onPublish(row);
          if (key === 'unpublish') void onUnpublish(row);
          if (key === 'archive') void onArchive(row);
        },
      }}
    >
      <Button type="text" icon={<EllipsisOutlined />} aria-label={`Дії для ${row.name}`} />
    </Dropdown>
  );

  const desktopColumns: TableColumnsType<TheoryTest> = [
    { title: 'Назва', dataIndex: 'name', ellipsis: true },
    {
      title: 'Урок',
      key: 'lesson',
      responsive: ['lg'],
      render: (_, row) => (
        <LessonName
          courseId={row.courseId ?? row.lesson?.courseId}
          lessonId={row.lessonId}
          courseLessonId={row.courseLessonId}
          title={row.lesson?.title}
          variant="title"
        />
      ),
    },
    {
      title: 'Прохідний бал',
      dataIndex: 'passingScore',
      responsive: ['md'],
      render: (value: number) => `${value}%`,
    },
    { title: 'Спроб', dataIndex: 'maxAttempts', responsive: ['md'] },
    {
      title: 'Статус',
      key: 'publicationStatus',
      render: (_, row) => {
        const publicationStatus = publicationStatusOf(row);
        return (
          <Tag color={TEST_STATUS_COLORS[publicationStatus]}>
            {TEST_STATUS_LABELS[publicationStatus]}
          </Tag>
        );
      },
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 80,
      render: (_, row) => <Flex justify="end">{openActions(row)}</Flex>,
    },
  ];

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Тести
          </Title>
          <Text type="secondary">
            Тест належить уроку курсу. Наступний урок відкриється студенту лише після того, як він складе цей тест.
          </Text>
        </Flex>
        {canManage ? (
          <Flex gap={8}>
            <Link to={`${cardPathPrefix}/attempts`}>
              <Button>Спроби студентів</Button>
            </Link>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsOpen(true)}>
              Створити тест
            </Button>
          </Flex>
        ) : (
          <Link to={`${cardPathPrefix}/attempts`}>
            <Button>Спроби студентів</Button>
          </Link>
        )}
      </Flex>

      {error ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити тести"
          description={getApiErrorMessage(error, 'Недостатньо прав або немає доступних курсів')}
        />
      ) : null}

      <Flex gap={12} wrap>
        <Input.Search
          allowClear
          placeholder="Пошук тесту"
          style={{ maxWidth: 320 }}
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <Select
          allowClear
          placeholder="Статус"
          style={{ minWidth: 160 }}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={(Object.keys(TEST_STATUS_LABELS) as TestStatus[]).map((value) => ({
            value,
            label: TEST_STATUS_LABELS[value],
          }))}
        />
      </Flex>

      {isMobile ? (
        <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
          <List
            loading={isLoading || isFetching}
            split={false}
            dataSource={pageTests}
            locale={{ emptyText: 'Тестів поки немає' }}
            renderItem={(row) => {
              const publicationStatus = publicationStatusOf(row);
              return (
                <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                  <div
                    style={{
                      width: '100%',
                      minWidth: 0,
                      padding: '12px 14px',
                      borderRadius: 12,
                      border: `1px solid ${token.colorBorderSecondary}`,
                      background: token.colorBgContainer,
                      boxSizing: 'border-box',
                    }}
                  >
                    <Flex justify="space-between" gap={8} align="flex-start">
                      <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
                        <Text strong style={{ wordBreak: 'break-word' }}>
                          {row.name}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          <LessonName
                            courseId={row.courseId ?? row.lesson?.courseId}
                            lessonId={row.lessonId}
                            courseLessonId={row.courseLessonId}
                            title={row.lesson?.title}
                            variant="title"
                          />
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Прохідний {row.passingScore}% · Спроб: {row.maxAttempts}
                        </Text>
                        <Tag
                          color={TEST_STATUS_COLORS[publicationStatus]}
                          style={{ marginInlineEnd: 0, width: 'fit-content' }}
                        >
                          {TEST_STATUS_LABELS[publicationStatus]}
                        </Tag>
                      </Flex>
                      {openActions(row)}
                    </Flex>
                  </div>
                </List.Item>
              );
            }}
          />
          {tests.length > DEFAULT_TABLE_PAGE_SIZE ? (
            <Flex justify="center">
              <Pagination
                current={page}
                pageSize={DEFAULT_TABLE_PAGE_SIZE}
                total={tests.length}
                size="small"
                showSizeChanger={false}
                onChange={setPage}
              />
            </Flex>
          ) : null}
        </Flex>
      ) : (
        <Table
          rowKey="id"
          tableLayout="fixed"
          rowSelection={rowSelection}
          loading={isLoading || isFetching}
          dataSource={tests}
          pagination={{
            current: page,
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            total: tests.length,
            onChange: setPage,
            showSizeChanger: false,
          }}
          columns={desktopColumns}
        />
      )}

      {canManage ? (
        <CreateTestModal
          open={isOpen}
          isSending={isCreating}
          courseOptions={(coursesData?.courses ?? []).map((course) => ({
            value: course.id,
            label: course.name,
          }))}
          onClose={() => setIsOpen(false)}
          onSubmit={(body) => void onCreate(body)}
        />
      ) : null}
    </Flex>
  );
};
