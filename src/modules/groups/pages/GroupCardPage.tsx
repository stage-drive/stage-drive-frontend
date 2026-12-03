import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Card,
  Descriptions,
  Dropdown,
  Empty,
  Flex,
  Form,
  Skeleton,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  BookOutlined,
  EditOutlined,
  EllipsisOutlined,
  PlusOutlined,
  SwapOutlined,
  UserDeleteOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { AddGroupStudentModal } from '@/modules/groups/components/AddGroupStudentModal';
import { AssignCourseModal } from '@/modules/groups/components/AssignCourseModal';
import { GroupFormModal, type GroupFormValues } from '@/modules/groups/components/GroupFormModal';
import { GroupStatusModal } from '@/modules/groups/components/GroupStatusModal';
import {
  GROUP_STATUS_COLORS,
  GROUP_STATUS_LABELS,
  GROUP_STATUS_TRANSITIONS,
} from '@/modules/groups/constants';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useAddGroupStudentMutation,
  useAssignGroupCourseMutation,
  useGetGroupStudentsQuery,
  useRemoveGroupStudentMutation,
  useUpdateGroupMutation,
  useUpdateGroupStatusMutation,
  type TrainingGroupStatus,
} from '@/store/api/endpoints/groupsApi';
import { useGetOrganizationMembersQuery } from '@/store/api/endpoints/usersApi';

const { Title, Text } = Typography;

interface GroupCardPageProps {
  mode?: 'manage' | 'view';
  listPath?: string;
}

export const GroupCardPage = ({
  mode = 'manage',
  listPath = '/admin/groups',
}: GroupCardPageProps) => {
  const { id = '' } = useParams<{ id: string }>();
  const { message, modal } = App.useApp();
  const { rowSelection } = useTableSelection();
  const [editForm] = Form.useForm<GroupFormValues>();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isCourseOpen, setIsCourseOpen] = useState(false);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);

  const { data, isLoading, isError } = useGetGroupStudentsQuery(id, { skip: !id });
  const { data: teachersData, isLoading: teachersLoading } = useGetOrganizationMembersQuery(
    { role: 'TEACHER', status: 'ACTIVE', limit: 100 },
    { skip: mode !== 'manage' },
  );
  const [updateGroup, { isLoading: isSaving }] = useUpdateGroupMutation();
  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateGroupStatusMutation();
  const [assignCourse, { isLoading: isAssigningCourse }] = useAssignGroupCourseMutation();
  const [addStudent, { isLoading: isAddingStudent }] = useAddGroupStudentMutation();
  const [removeStudent] = useRemoveGroupStudentMutation();

  const group = data?.group;
  const students = data?.students ?? [];
  const nextStatuses = useMemo(
    () => (group ? GROUP_STATUS_TRANSITIONS[group.status] : []),
    [group],
  );

  const teacherOptions = (teachersData?.users ?? []).map((user) => ({
    value: user.id,
    label: `${user.lastName} ${user.firstName}`,
  }));

  const onEdit = async (values: GroupFormValues) => {
    if (!group) return;
    try {
      await updateGroup({
        id: group.id,
        body: {
          name: values.name.trim(),
          teacherId: values.teacherId,
          startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : null,
          endDate: values.endDate ? values.endDate.format('YYYY-MM-DD') : null,
        },
      }).unwrap();
      message.success('Групу збережено');
      setIsEditOpen(false);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося зберегти групу'));
    }
  };

  const onStatus = async (status: TrainingGroupStatus) => {
    if (!group) return;
    try {
      await updateStatus({ id: group.id, body: { status } }).unwrap();
      message.success('Статус групи змінено');
      setIsStatusOpen(false);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося змінити статус'));
    }
  };

  const onCourse = async (courseId: string | null) => {
    if (!group) return;
    try {
      await assignCourse({ id: group.id, body: { courseId } }).unwrap();
      message.success(courseId ? 'Курс призначено' : 'Курс знято');
      setIsCourseOpen(false);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося змінити курс'));
    }
  };

  const onAddStudent = async (studentId: string) => {
    if (!group) return;
    try {
      await addStudent({ id: group.id, body: { studentId } }).unwrap();
      message.success('Студента додано до групи');
      setIsAddStudentOpen(false);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося додати студента'));
    }
  };

  const onRemoveStudent = (studentId: string, studentName: string) => {
    if (!group) return;
    modal.confirm({
      title: 'Видалити студента з групи?',
      content: `${studentName} буде відраховано з цієї групи.`,
      okText: 'Видалити',
      okType: 'danger',
      cancelText: 'Скасувати',
      onOk: async () => {
        try {
          await removeStudent({ id: group.id, studentId }).unwrap();
          message.success('Студента видалено з групи');
        } catch (err: unknown) {
          message.error(getApiErrorMessage(err, 'Не вдалося видалити студента'));
        }
      },
    });
  };

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (isError || !group) {
    return (
      <Flex vertical gap={16}>
        <Breadcrumb
          items={[{ title: <Link to={listPath}>Навчальні групи</Link> }, { title: 'Група' }]}
        />
        <Alert type="error" showIcon title="Не вдалося завантажити групу" />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={24}>
      <Breadcrumb
        items={[{ title: <Link to={listPath}>Навчальні групи</Link> }, { title: group.name }]}
      />

      <Card>
        <Flex vertical gap={20}>
          <Flex align="flex-start" justify="space-between" gap={16} wrap>
            <Flex align="center" gap={8} wrap>
              <Title level={3} style={{ margin: 0 }}>
                {group.name}
              </Title>
              <Tag color={GROUP_STATUS_COLORS[group.status]}>
                {GROUP_STATUS_LABELS[group.status]}
              </Tag>
            </Flex>
            {mode === 'manage' ? (
              <Flex gap={8} wrap>
                <Button icon={<EditOutlined />} onClick={() => setIsEditOpen(true)}>
                  Редагувати
                </Button>
                <Button icon={<BookOutlined />} onClick={() => setIsCourseOpen(true)}>
                  Курс
                </Button>
                <Button
                  icon={<SwapOutlined />}
                  disabled={nextStatuses.length === 0}
                  onClick={() => setIsStatusOpen(true)}
                >
                  Статус
                </Button>
              </Flex>
            ) : null}
          </Flex>

          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Викладач">
              {group.teacher.lastName} {group.teacher.firstName}
            </Descriptions.Item>
            <Descriptions.Item label="Курс">
              {group.course?.name ?? <Text type="secondary">Не призначено</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="Студентів">{group.studentsCount}</Descriptions.Item>
            <Descriptions.Item label="Початок">
              {group.startDate
                ? new Date(group.startDate).toLocaleDateString('uk-UA')
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Завершення">
              {group.endDate ? new Date(group.endDate).toLocaleDateString('uk-UA') : '—'}
            </Descriptions.Item>
          </Descriptions>
        </Flex>
      </Card>

      <Card
        title="Склад групи"
        extra={
          mode === 'manage' ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setIsAddStudentOpen(true)}
            >
              Додати студента
            </Button>
          ) : null
        }
      >
        {students.length === 0 ? (
          <Empty description="У групі ще немає студентів" />
        ) : (
          <Table
            rowKey="id"
            rowSelection={rowSelection}
            pagination={{
              pageSize: DEFAULT_TABLE_PAGE_SIZE,
              showSizeChanger: false,
            }}
            dataSource={students}
            columns={[
              {
                title: 'ПІБ',
                key: 'name',
                render: (_, row) => `${row.lastName} ${row.firstName}`,
              },
              { title: 'Email', dataIndex: 'email' },
              {
                title: 'Телефон',
                dataIndex: 'phone',
                render: (phone: string | null | undefined) => phone || '—',
              },
              {
                title: 'Статус навчання',
                dataIndex: 'trainingStatus',
                render: (value: string | null) => value ?? '—',
              },
              {
                title: 'Зараховано',
                dataIndex: 'enrolledAt',
                render: (value: string) => new Date(value).toLocaleDateString('uk-UA'),
              },
              ...(mode === 'manage'
                ? [
                    {
                      title: 'Дії',
                      key: 'actions',
                      width: 80,
                      render: (_: unknown, row: (typeof students)[number]) => (
                        <Flex justify="end">
                          <Dropdown
                            trigger={['click']}
                            menu={{
                              items: [
                                {
                                  key: 'remove',
                                  icon: <UserDeleteOutlined />,
                                  label: 'Вилучити з групи',
                                  danger: true,
                                },
                              ],
                              onClick: ({ key }) => {
                                if (key === 'remove') {
                                  onRemoveStudent(
                                    row.id,
                                    `${row.lastName} ${row.firstName}`,
                                  );
                                }
                              },
                            }}
                          >
                            <Button
                              type="text"
                              icon={<EllipsisOutlined />}
                              aria-label={`Дії для ${row.lastName} ${row.firstName}`}
                            />
                          </Dropdown>
                        </Flex>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        )}
      </Card>

      {mode === 'manage' ? (
        <>
          <GroupFormModal
            open={isEditOpen}
            title="Редагувати групу"
            okText="Зберегти"
            isSending={isSaving}
            form={editForm}
            teacherOptions={teacherOptions}
            teachersLoading={teachersLoading}
            initialValues={{
              name: group.name,
              teacherId: group.teacher.id,
              startDate: group.startDate ? dayjs(group.startDate) : null,
              endDate: group.endDate ? dayjs(group.endDate) : null,
            }}
            onClose={() => setIsEditOpen(false)}
            onSubmit={onEdit}
          />
          <GroupStatusModal
            open={isStatusOpen}
            isSending={isUpdatingStatus}
            options={nextStatuses}
            onClose={() => setIsStatusOpen(false)}
            onSubmit={onStatus}
          />
          <AssignCourseModal
            open={isCourseOpen}
            isSending={isAssigningCourse}
            currentCourseId={group.course?.id}
            onClose={() => setIsCourseOpen(false)}
            onSubmit={onCourse}
          />
          <AddGroupStudentModal
            open={isAddStudentOpen}
            isSending={isAddingStudent}
            onClose={() => setIsAddStudentOpen(false)}
            onSubmit={onAddStudent}
          />
        </>
      ) : null}
    </Flex>
  );
};
