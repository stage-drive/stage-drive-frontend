import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Checkbox,
  Dropdown,
  Flex,
  Form,
  Grid,
  Input,
  List,
  Modal,
  Pagination,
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
  COURSE_PUBLICATION_COLORS,
  COURSE_PUBLICATION_LABELS,
  COURSE_STATUS_COLORS,
  COURSE_STATUS_LABELS,
} from '@/modules/courses/constants';
import { DEFAULT_TABLE_PAGE_SIZE, useTableSelection } from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useCreateCourseMutation,
  useDeleteCourseMutation,
  useGetCoursesQuery,
  useGetMyTeachingCoursesQuery,
  useUpdateCoursePublicationMutation,
  type CourseListItem,
  type CoursePublicationStatus,
  type CourseStatus,
} from '@/store/api/endpoints/coursesApi';

const { Text, Title } = Typography;

/** manage = ADMIN; content = TEACHER (без створення курсу); view = лише перегляд */
export type CoursesPageMode = 'manage' | 'content' | 'view';

interface CoursesPageProps {
  mode?: CoursesPageMode;
  cardPathPrefix?: string;
}

export const CoursesPage = ({
  mode = 'manage',
  cardPathPrefix = '/admin/theory',
}: CoursesPageProps) => {
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { token } = theme.useToken();
  const { rowSelection } = useTableSelection();
  const [form] = Form.useForm<{ name: string; description?: string }>();
  const [isOpen, setIsOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  // ADMIN: GET /courses. TEACHER: курси зі своїх груп (GET /courses дає 403).
  const adminCourses = useGetCoursesQuery(undefined, { skip: mode !== 'manage' });
  const teacherCourses = useGetMyTeachingCoursesQuery(undefined, { skip: mode === 'manage' });
  const activeQuery = mode === 'manage' ? adminCourses : teacherCourses;
  const { data, isLoading, isFetching, error } = activeQuery;
  const [createCourse, { isLoading: isCreating }] = useCreateCourseMutation();
  const [deleteCourse, { isLoading: isDeleting }] = useDeleteCourseMutation();
  const [updatePublication] = useUpdateCoursePublicationMutation();
  const canCreateCourse = mode === 'manage';
  const canPublish = mode === 'manage';
  const canArchive = mode === 'manage';
  const canOpenEditor = mode !== 'view';
  const courses = (data?.courses ?? []).filter(
    (course) => showArchived || course.status !== 'ARCHIVED',
  );
  const pageCourses = courses.slice(
    (page - 1) * DEFAULT_TABLE_PAGE_SIZE,
    page * DEFAULT_TABLE_PAGE_SIZE,
  );

  const openActions = (row: CourseListItem) => {
    const isArchived = row.status === 'ARCHIVED';
    return (
      <Dropdown
        trigger={['click']}
        menu={{
          items: [
            {
              key: 'open',
              icon: canOpenEditor ? <EditOutlined /> : <EyeOutlined />,
              label: canOpenEditor ? 'Відкрити курс' : 'Переглянути',
            },
            ...(canPublish && !isArchived
              ? [
                  {
                    key: 'publication',
                    icon:
                      row.publicationStatus === 'PUBLISHED' ? (
                        <StopOutlined />
                      ) : (
                        <CloudUploadOutlined />
                      ),
                    label:
                      row.publicationStatus === 'PUBLISHED'
                        ? 'Зняти з публікації'
                        : 'Опублікувати',
                  },
                ]
              : []),
            ...(canArchive && !isArchived
              ? [
                  {
                    key: 'archive',
                    icon: <StopOutlined />,
                    danger: true,
                    label: 'Архівувати',
                  },
                ]
              : []),
          ],
          onClick: ({ key }) => {
            if (key === 'open') navigate(`${cardPathPrefix}/${row.id}`);
            if (key === 'publication') void togglePublication(row);
            if (key === 'archive') archiveCourse(row);
          },
        }}
      >
        <Button
          type="text"
          icon={<EllipsisOutlined />}
          aria-label={`Дії для ${row.name}`}
        />
      </Dropdown>
    );
  };

  const desktopColumns: TableColumnsType<CourseListItem> = [
    {
      title: 'Назва',
      dataIndex: 'name',
      ellipsis: true,
      render: (name: string, row) => (
        <Link to={`${cardPathPrefix}/${row.id}`}>
          {name}
          <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
            Відкрити → теми та уроки
          </Text>
        </Link>
      ),
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      render: (status: CourseStatus) => (
        <Tag color={COURSE_STATUS_COLORS[status]}>{COURSE_STATUS_LABELS[status]}</Tag>
      ),
    },
    {
      title: 'Публікація',
      dataIndex: 'publicationStatus',
      responsive: ['md'],
      render: (value: CoursePublicationStatus) => (
        <Tag color={COURSE_PUBLICATION_COLORS[value]}>{COURSE_PUBLICATION_LABELS[value]}</Tag>
      ),
    },
    {
      title: 'Дії',
      key: 'actions',
      width: 80,
      render: (_: unknown, row: CourseListItem) => (
        <Flex justify="end">{openActions(row)}</Flex>
      ),
    },
  ];

  const onCreate = async (values: { name: string; description?: string }) => {
    try {
      const course = await createCourse({
        name: values.name.trim(),
        description: values.description?.trim() || null,
      }).unwrap();
      message.success('Курс створено. Додайте теми та уроки.');
      setIsOpen(false);
      form.resetFields();
      navigate(`${cardPathPrefix}/${course.id}`);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося створити курс'));
    }
  };

  const togglePublication = async (course: CourseListItem) => {
    const next: CoursePublicationStatus =
      course.publicationStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await updatePublication({ id: course.id, body: { publicationStatus: next } }).unwrap();
      message.success(next === 'PUBLISHED' ? 'Курс опубліковано' : 'Курс знято з публікації');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося змінити публікацію'));
    }
  };

  const archiveCourse = (course: CourseListItem) => {
    modal.confirm({
      title: 'Архівувати теоретичний курс?',
      content: `Курс «${course.name}» зникне зі списку активних. З бази він не видаляється: теми, уроки й прогрес лишаються. Призначити його новій групі вже не можна.`,
      okText: 'Архівувати',
      okButtonProps: { danger: true, loading: isDeleting },
      cancelText: 'Скасувати',
      onOk: async () => {
        try {
          await deleteCourse(course.id).unwrap();
          message.success('Курс архівовано');
        } catch (err: unknown) {
          message.error(getApiErrorMessage(err, 'Не вдалося архівувати курс'));
        }
      },
    });
  };

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Теоретичні курси
          </Title>
          <Text type="secondary">
            Курс → тема → урок → матеріали. Один курс на всю школу, для всіх категорій; групі його лише призначають.
            Відео YouTube — матеріал уроку. Очне заняття ставиться окремо в розкладі.
          </Text>
        </Flex>
        {canCreateCourse ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsOpen(true)}>
            Створити курс
          </Button>
        ) : null}
      </Flex>

      {error ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити курси"
          description={getApiErrorMessage(error, 'Перевірте доступ або спробуйте пізніше')}
        />
      ) : null}

      {mode === 'manage' ? (
        <Checkbox
          checked={showArchived}
          onChange={(event) => {
            setShowArchived(event.target.checked);
            setPage(1);
          }}
        >
          Показати архів
        </Checkbox>
      ) : null}

      {isMobile ? (
        <Flex vertical gap={8} style={{ width: '100%', minWidth: 0 }}>
          <List
            loading={isLoading || isFetching}
            split={false}
            dataSource={pageCourses}
            locale={{
              emptyText: showArchived ? 'Курсів поки немає' : 'Немає активних курсів',
            }}
            renderItem={(row) => (
              <List.Item style={{ padding: '0 0 8px', border: 'none' }}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`${cardPathPrefix}/${row.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      navigate(`${cardPathPrefix}/${row.id}`);
                    }
                  }}
                  style={{
                    width: '100%',
                    minWidth: 0,
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: `1px solid ${token.colorBorderSecondary}`,
                    background: token.colorBgContainer,
                    boxSizing: 'border-box',
                    cursor: 'pointer',
                  }}
                >
                  <Flex justify="space-between" gap={8} align="flex-start">
                    <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
                      <Text strong style={{ wordBreak: 'break-word' }}>
                        {row.name}
                      </Text>
                      <Flex gap={6} wrap>
                        <Tag
                          color={COURSE_STATUS_COLORS[row.status]}
                          style={{ marginInlineEnd: 0 }}
                        >
                          {COURSE_STATUS_LABELS[row.status]}
                        </Tag>
                        <Tag
                          color={COURSE_PUBLICATION_COLORS[row.publicationStatus]}
                          style={{ marginInlineEnd: 0 }}
                        >
                          {COURSE_PUBLICATION_LABELS[row.publicationStatus]}
                        </Tag>
                      </Flex>
                    </Flex>
                    <div onClick={(event) => event.stopPropagation()}>{openActions(row)}</div>
                  </Flex>
                </div>
              </List.Item>
            )}
          />
          {courses.length > DEFAULT_TABLE_PAGE_SIZE ? (
            <Flex justify="center">
              <Pagination
                current={page}
                pageSize={DEFAULT_TABLE_PAGE_SIZE}
                total={courses.length}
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
          dataSource={courses}
          locale={{ emptyText: showArchived ? 'Курсів поки немає' : 'Немає активних курсів' }}
          pagination={{
            pageSize: DEFAULT_TABLE_PAGE_SIZE,
            showSizeChanger: false,
          }}
          columns={desktopColumns}
        />
      )}

      <Modal
        centered
        title="Новий теоретичний курс"
        open={isOpen}
        okText="Створити"
        cancelText="Скасувати"
        confirmLoading={isCreating}
        onCancel={() => {
          form.resetFields();
          setIsOpen(false);
        }}
        onOk={() => void form.validateFields().then(onCreate)}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="Назва курсу"
            name="name"
            rules={[
              { required: true, message: 'Введіть назву' },
              { max: 120, message: 'Максимум 120 символів' },
            ]}
            extra="Один курс на школу, не окремий для кожної групи. Наприклад: Правила дорожнього руху."
          >
            <Input placeholder="Правила дорожнього руху" />
          </Form.Item>
          <Form.Item label="Опис" name="description" rules={[{ max: 2000 }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </Flex>
  );
};
