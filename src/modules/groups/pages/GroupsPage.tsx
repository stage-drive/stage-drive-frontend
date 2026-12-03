import { useMemo, useState } from 'react';
import { Alert, App, Button, Flex, Form, Input, Select, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { GroupFormModal, type GroupFormValues } from '@/modules/groups/components/GroupFormModal';
import { GroupStatusModal } from '@/modules/groups/components/GroupStatusModal';
import { GroupsTable } from '@/modules/groups/components/GroupsTable';
import {
  GROUP_STATUS_LABELS,
  GROUP_STATUS_TRANSITIONS,
} from '@/modules/groups/constants';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useCreateGroupMutation,
  useGetGroupsQuery,
  useGetMyTeachingGroupsQuery,
  useUpdateGroupStatusMutation,
  type TrainingGroupListItem,
  type TrainingGroupStatus,
} from '@/store/api/endpoints/groupsApi';
import { useGetOrganizationMembersQuery } from '@/store/api/endpoints/usersApi';

const { Title } = Typography;

interface GroupsPageProps {
  mode?: 'manage' | 'view';
  cardPathPrefix?: string;
}

export const GroupsPage = ({
  mode = 'manage',
  cardPathPrefix = '/admin/groups',
}: GroupsPageProps) => {
  const { message } = App.useApp();
  const [addForm] = Form.useForm<GroupFormValues>();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [statusGroup, setStatusGroup] = useState<TrainingGroupListItem | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TrainingGroupStatus>();

  // ADMIN: GET /groups. TEACHER: свої групи з period/course (GET /groups дає 403).
  const adminGroups = useGetGroupsQuery(undefined, { skip: mode === 'view' });
  const myGroups = useGetMyTeachingGroupsQuery(undefined, { skip: mode !== 'view' });
  const { data: teachersData, isLoading: teachersLoading } = useGetOrganizationMembersQuery(
    { role: 'TEACHER', status: 'ACTIVE', limit: 100 },
    { skip: mode !== 'manage' },
  );
  const [createGroup, { isLoading: isCreating }] = useCreateGroupMutation();
  const [updateGroupStatus, { isLoading: isUpdatingStatus }] = useUpdateGroupStatusMutation();

  const activeQuery = mode === 'view' ? myGroups : adminGroups;
  const { isLoading, isFetching, error } = activeQuery;

  const teacherOptions = (teachersData?.users ?? []).map((user) => ({
    value: user.id,
    label: `${user.lastName} ${user.firstName}`,
  }));

  const groups = useMemo(() => {
    const list = activeQuery.data?.groups ?? [];
    const query = search.trim().toLowerCase();
    return list.filter((group) => {
      if (status && group.status !== status) return false;
      if (!query) return true;
      const teacher = `${group.teacher.lastName} ${group.teacher.firstName}`.toLowerCase();
      return (
        group.name.toLowerCase().includes(query) ||
        teacher.includes(query) ||
        (group.course?.name ?? '').toLowerCase().includes(query)
      );
    });
  }, [activeQuery.data?.groups, search, status]);

  const onCreate = async (values: GroupFormValues) => {
    try {
      await createGroup({
        name: values.name.trim(),
        teacherId: values.teacherId,
        startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : undefined,
        endDate: values.endDate ? values.endDate.format('YYYY-MM-DD') : undefined,
      }).unwrap();
      message.success('Групу створено');
      setIsAddOpen(false);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося створити групу'));
    }
  };

  const onChangeStatus = async (nextStatus: TrainingGroupStatus) => {
    if (!statusGroup) return;
    try {
      await updateGroupStatus({
        id: statusGroup.id,
        body: { status: nextStatus },
      }).unwrap();
      message.success(
        nextStatus === 'ACTIVE' ? 'Групу активовано' : 'Статус групи змінено',
      );
      setStatusGroup(null);
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося змінити статус'));
    }
  };

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Title level={3} style={{ margin: 0 }}>
          Навчальні групи
        </Title>
        {mode === 'manage' ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsAddOpen(true)}>
            Створити групу
          </Button>
        ) : null}
      </Flex>

      {error ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити групи"
          description={getApiErrorMessage(error, 'Перевірте доступ або спробуйте пізніше')}
        />
      ) : null}

      <Flex gap={12} wrap>
        <Input.Search
          allowClear
          placeholder="Пошук за назвою, викладачем або курсом"
          style={{ maxWidth: 360 }}
          onSearch={setSearch}
          onChange={(event) => {
            if (!event.target.value) setSearch('');
          }}
        />
        <Select
          allowClear
          placeholder="Статус"
          style={{ minWidth: 180 }}
          value={status}
          onChange={(value) => setStatus(value)}
          options={(Object.keys(GROUP_STATUS_LABELS) as TrainingGroupStatus[]).map((value) => ({
            value,
            label: GROUP_STATUS_LABELS[value],
          }))}
        />
      </Flex>

      <GroupsTable
        groups={groups}
        loading={isLoading || isFetching}
        mode={mode}
        cardPathPrefix={cardPathPrefix}
        onChangeStatus={mode === 'manage' ? setStatusGroup : undefined}
      />

      {mode === 'manage' ? (
        <>
          <GroupFormModal
            open={isAddOpen}
            title="Нова навчальна група"
            okText="Створити"
            isSending={isCreating}
            form={addForm}
            teacherOptions={teacherOptions}
            teachersLoading={teachersLoading}
            onClose={() => setIsAddOpen(false)}
            onSubmit={onCreate}
          />
          <GroupStatusModal
            open={Boolean(statusGroup)}
            isSending={isUpdatingStatus}
            options={statusGroup ? GROUP_STATUS_TRANSITIONS[statusGroup.status] : []}
            onClose={() => setStatusGroup(null)}
            onSubmit={onChangeStatus}
          />
        </>
      ) : null}
    </Flex>
  );
};
