import React, { useEffect, useMemo, useState } from 'react';
import { Alert, App, Button, Flex, Form, Input, Select } from 'antd';
import type { TableProps } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { formatUkrainianPhone, normalizeUkrainianPhone } from '@/shared/utils/ukrainianPhone';
import { AddStudentModal } from '@/modules/students/components/AddStudentModal';
import { EditStudentModal } from '@/modules/students/components/EditStudentModal';
import { type StudentFormValues } from '@/modules/students/components/StudentFormModal';
import { StudentsStatsCards } from '@/modules/students/components/StudentsStatsCards';
import { StudentsTable } from '@/modules/students/components/StudentsTable';
import {
  STUDENT_CATEGORIES,
  TRAINING_STATUS_LABELS,
} from '@/modules/students/constants';
import { buildUpdateStudentBody, profileDetailsFromCard } from '@/modules/students/utils/studentProfileForm';
import { useGetGroupsQuery } from '@/store/api/endpoints/groupsApi';
import {
  useArchiveStudentMutation,
  useCreateStudentMutation,
  useGetStudentQuery,
  useGetStudentsQuery,
  useUpdateStudentMutation,
  type StudentCategory,
  type StudentListItem,
  type StudentSortBy,
  type TrainingStatus,
} from '@/store/api/endpoints/studentsApi';

const PAGE_SIZE = 20;

interface StudentsPageProps {
  mode?: 'manage' | 'view';
  cardPathPrefix?: string;
}

const trainingStatusOptions = (Object.keys(TRAINING_STATUS_LABELS) as TrainingStatus[]).map(
  (value) => ({ value, label: TRAINING_STATUS_LABELS[value] }),
);

const categoryOptions = STUDENT_CATEGORIES.map((value) => ({ value, label: value }));

const sortFields: StudentSortBy[] = ['firstName', 'lastName', 'email', 'phone', 'status', 'createdAt'];

const isSortField = (value: string): value is StudentSortBy =>
  sortFields.includes(value as StudentSortBy);

export const StudentsPage: React.FC<StudentsPageProps> = ({
  mode = 'manage',
  cardPathPrefix = '/admin/students',
}) => {
  const [addForm] = Form.useForm<StudentFormValues>();
  const [editForm] = Form.useForm<StudentFormValues>();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentListItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [groupId, setGroupId] = useState<string>();
  const [trainingStatus, setTrainingStatus] = useState<TrainingStatus>();
  const [category, setCategory] = useState<StudentCategory>();
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<StudentSortBy>('lastName');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const [createStudent, { isLoading: isSending }] = useCreateStudentMutation();
  const [updateStudent, { isLoading: isSaving }] = useUpdateStudentMutation();
  const [archiveStudent] = useArchiveStudentMutation();
  const { data: studentCard, isFetching: isStudentLoading } = useGetStudentQuery(
    editingStudent?.id ?? '',
    { skip: !editingStudent },
  );
  const { data: groupsData } = useGetGroupsQuery();

  const listQuery = {
    search,
    groupId,
    trainingStatus,
    category,
    sortBy,
    sortOrder,
    page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isFetching, error } = useGetStudentsQuery(listQuery);
  const { data: totalData, isLoading: totalLoading } = useGetStudentsQuery({ limit: 1, page: 1 });
  const { data: activeData, isLoading: activeLoading } = useGetStudentsQuery({
    status: 'ACTIVE',
    limit: 1,
    page: 1,
  });
  const { data: awaitingData, isLoading: awaitingLoading } = useGetStudentsQuery({
    trainingStatus: 'NEW',
    limit: 1,
    page: 1,
  });
  const { data: archivedData, isLoading: archivedLoading } = useGetStudentsQuery({
    status: 'ARCHIVED',
    limit: 1,
    page: 1,
  });

  const { message, modal } = App.useApp();

  const stats = useMemo(
    () => ({
      total: totalData?.pagination.total ?? 0,
      active: activeData?.pagination.total ?? 0,
      awaitingAccess: awaitingData?.pagination.total ?? 0,
      archived: archivedData?.pagination.total ?? 0,
    }),
    [totalData, activeData, awaitingData, archivedData],
  );

  const groupOptions = useMemo(
    () =>
      (groupsData?.groups ?? []).map((group) => ({
        value: group.id,
        label: group.name,
      })),
    [groupsData?.groups],
  );

  const openAddStudentModal = () => {
    addForm.resetFields();
    setIsAddOpen(true);
  };

  const onFinish = async (values: StudentFormValues) => {
    try {
      await createStudent({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone ? normalizeUkrainianPhone(values.phone) : undefined,
        groupId: values.groupId || undefined,
        category: values.category as StudentCategory | undefined,
        transmission: values.transmission as 'MANUAL' | 'AUTOMATIC' | undefined,
      }).unwrap();

      message.success('Студента успішно створено і запрошення надіслано');
      setIsAddOpen(false);
      addForm.resetFields();
    } catch (createError: unknown) {
      const apiMessage = (createError as { data?: { message?: string | string[] } }).data?.message;
      message.error(
        Array.isArray(apiMessage)
          ? apiMessage.join(', ')
          : apiMessage || 'Не вдалося надіслати запрошення студенту',
      );
    }
  };

  const openEditStudent = (student: StudentListItem) => {
    editForm.setFieldsValue({
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      phone: student.phone ? formatUkrainianPhone(student.phone) : undefined,
      category: student.category ?? undefined,
      transmission: student.transmission ?? undefined,
    });
    setEditingStudent(student);
  };

  useEffect(() => {
    if (!editingStudent || !studentCard || studentCard.id !== editingStudent.id) return;
    editForm.setFieldsValue({
      category: studentCard.student?.category ?? undefined,
      transmission: studentCard.student?.transmission ?? undefined,
      ...profileDetailsFromCard(studentCard),
    });
  }, [editingStudent, editForm, studentCard]);

  const onEditFinish = async (values: StudentFormValues) => {
    if (!editingStudent) return;

    try {
      await updateStudent({
        id: editingStudent.id,
        body: buildUpdateStudentBody(values),
      }).unwrap();
      message.success('Дані студента збережено');
      setEditingStudent(null);
      editForm.resetFields();
    } catch (editError: unknown) {
      const apiMessage = (editError as { data?: { message?: string | string[] } }).data?.message;
      message.error(
        Array.isArray(apiMessage)
          ? apiMessage.join(', ')
          : apiMessage || 'Не вдалося зберегти студента',
      );
    }
  };

  const onDeleteStudent = (student: StudentListItem) => {
    modal.confirm({
      title: 'Архівувати студента?',
      content: `${student.lastName} ${student.firstName} буде архівовано. Заняття й оплати залишаться в системі.`,
      okText: 'Архівувати',
      cancelText: 'Скасувати',
      okButtonProps: { danger: true },
      onOk: async () => {
        setDeletingId(student.id);
        try {
          await archiveStudent(student.id).unwrap();
          message.success('Студента архівовано');
        } catch (archiveError: unknown) {
          const apiMessage = (archiveError as { data?: { message?: string | string[] } }).data
            ?.message;
          message.error(
            Array.isArray(apiMessage)
              ? apiMessage.join(', ')
              : apiMessage || 'Не вдалося архівувати студента',
          );
        } finally {
          setDeletingId(null);
        }
      },
    });
  };

  const onTableChange: TableProps<StudentListItem>['onChange'] = (pagination, _filters, sorter) => {
    setPage(pagination.current ?? 1);

    if (Array.isArray(sorter)) return;

    const field =
      typeof sorter.columnKey === 'string' && sorter.columnKey === 'student'
        ? 'lastName'
        : typeof sorter.field === 'string'
          ? sorter.field
          : undefined;

    if (field && isSortField(field)) {
      setSortBy(field);
      setSortOrder(sorter.order === 'descend' ? 'desc' : 'asc');
    }
  };

  return (
    <Flex vertical gap={16}>
      <StudentsStatsCards
        stats={stats}
        loading={totalLoading || activeLoading || awaitingLoading || archivedLoading}
      />

      <Flex align="center" justify="space-between" wrap gap={12}>
        <Flex gap={12} wrap>
          <Input.Search
            allowClear
            placeholder="Пошук студента..."
            onSearch={(value) => {
              setSearch(value.trim());
              setPage(1);
            }}
            style={{ width: 260 }}
          />
          <Select
            allowClear
            placeholder="Усі групи"
            value={groupId}
            options={groupOptions}
            onChange={(value) => {
              setGroupId(value);
              setPage(1);
            }}
            style={{ width: 180 }}
            showSearch
            optionFilterProp="label"
          />
          <Select
            allowClear
            placeholder="Усі статуси"
            value={trainingStatus}
            options={trainingStatusOptions}
            onChange={(value) => {
              setTrainingStatus(value);
              setPage(1);
            }}
            style={{ width: 180 }}
          />
          <Select
            allowClear
            placeholder="Усі категорії"
            value={category}
            options={categoryOptions}
            onChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
            style={{ width: 160 }}
          />
        </Flex>
        {mode === 'manage' ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={openAddStudentModal}>
            Додати студента
          </Button>
        ) : null}
      </Flex>

      {error ? (
        <Alert type="error" showIcon title="Не вдалося завантажити список студентів" />
      ) : null}

      <StudentsTable
        students={data?.students ?? []}
        loading={isLoading || isFetching}
        page={page}
        pageSize={PAGE_SIZE}
        total={data?.pagination.total ?? 0}
        deletingId={deletingId}
        cardPathPrefix={cardPathPrefix}
        mode={mode}
        onChange={onTableChange}
        onEdit={openEditStudent}
        onDelete={onDeleteStudent}
      />

      {mode === 'manage' ? (
        <>
          <AddStudentModal
            open={isAddOpen}
            form={addForm}
            isSending={isSending}
            onClose={() => {
              addForm.resetFields();
              setIsAddOpen(false);
            }}
            onSubmit={onFinish}
          />

          <EditStudentModal
            open={Boolean(editingStudent)}
            form={editForm}
            isSending={isSaving || isStudentLoading}
            studentName={
              editingStudent
                ? `${editingStudent.lastName} ${editingStudent.firstName}`
                : undefined
            }
            onClose={() => {
              editForm.resetFields();
              setEditingStudent(null);
            }}
            onSubmit={onEditFinish}
          />
        </>
      ) : null}
    </Flex>
  );
};
