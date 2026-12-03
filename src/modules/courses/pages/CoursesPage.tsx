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
  Input,
  Modal,
  Table,
  Tag,
  Typography,
} from 'antd';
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
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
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
  const { rowSelection } = useTableSelection();
  const [form] = Form.useForm<{ name: string; description?: string }>();
  const [isOpen, setIsOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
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
          onChange={(event) => setShowArchived(event.target.checked)}
        >
          Показати архів
        </Checkbox>
      ) : null}

      <Table
        rowKey="id"
        rowSelection={rowSelection}
        loading={isLoading || isFetching}
        dataSource={courses}
        locale={{ emptyText: showArchived ? 'Курсів поки немає' : 'Немає активних курсів' }}
        pagination={{
          pageSize: DEFAULT_TABLE_PAGE_SIZE,
          showSizeChanger: false,
        }}
        columns={[
          {
            title: 'Назва',
            dataIndex: 'name',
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
              <Tag color={COURSE_STATUS_COLORS[status]}>
                {COURSE_STATUS_LABELS[status]}
              </Tag>
            ),
          },
          {
            title: 'Публікація',
            dataIndex: 'publicationStatus',
            render: (value: CoursePublicationStatus) => (
              <Tag color={COURSE_PUBLICATION_COLORS[value]}>
                {COURSE_PUBLICATION_LABELS[value]}
              </Tag>
            ),
          },
          {
            title: 'Дії',
            key: 'actions',
            width: 80,
            render: (_: unknown, row: CourseListItem) => {
              const isArchived = row.status === 'ARCHIVED';
              return (
                <Flex justify="end">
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
                </Flex>
              );
            },
          },
        ]}
      />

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
