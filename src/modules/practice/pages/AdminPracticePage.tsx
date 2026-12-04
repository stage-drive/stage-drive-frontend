import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Card, Flex, Skeleton, Tabs, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { CancelLessonModal } from '@/modules/schedule/components/CancelLessonModal';
import { RescheduleLessonModal } from '@/modules/schedule/components/RescheduleLessonModal';
import { readLessonActionError, type LessonActionError } from '@/modules/schedule/utils/lessonErrors';
import { CreatePracticeSlotModal } from '@/modules/practice/components/CreatePracticeSlotModal';
import { EditPracticeSlotModal } from '@/modules/practice/components/EditPracticeSlotModal';
import { PracticeAdminTable } from '@/modules/practice/components/PracticeAdminTable';
import { PracticeDetailsModal } from '@/modules/practice/components/PracticeDetailsModal';
import {
  compareByStart,
  isOpenPracticeSlot,
  mergePracticeLessons,
  recentPracticeQuery,
  upcomingPracticeQuery,
} from '@/modules/practice/utils/practiceRules';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useCancelPracticeLessonMutation,
  useConfirmPracticeLessonMutation,
  useCreatePracticeSlotMutation,
  useDeletePracticeLessonMutation,
  useGetPracticeLessonsQuery,
  useRejectPracticeLessonMutation,
  useReschedulePracticeLessonMutation,
  useUpdatePracticeLessonMutation,
  type PracticeLesson,
} from '@/store/api/endpoints/lessonsApi';

const { Text, Title } = Typography;
const upcomingRange = upcomingPracticeQuery();
const historyRange = recentPracticeQuery();

export const AdminPracticePage = () => {
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const upcoming = useGetPracticeLessonsQuery(upcomingRange);
  const historyQuery = useGetPracticeLessonsQuery(historyRange);
  const data = upcoming.data ?? historyQuery.data;
  const isLoading = !data && (upcoming.isLoading || historyQuery.isLoading);
  const isError = !data && (upcoming.isError || historyQuery.isError);
  const refetch = () => {
    void upcoming.refetch();
    void historyQuery.refetch();
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const focusLessonId = searchParams.get('lesson');
  const [tab, setTab] = useState('scheduled');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [details, setDetails] = useState<PracticeLesson | null>(null);
  const [editing, setEditing] = useState<PracticeLesson | null>(null);
  const [moving, setMoving] = useState<PracticeLesson | null>(null);
  const [cancelling, setCancelling] = useState<PracticeLesson | null>(null);
  const [rejecting, setRejecting] = useState<PracticeLesson | null>(null);
  const [actionError, setActionError] = useState<LessonActionError | null>(null);

  const [createSlot, { isLoading: isCreating }] = useCreatePracticeSlotMutation();
  const [updateLesson, { isLoading: isSaving }] = useUpdatePracticeLessonMutation();
  const [rescheduleLesson, { isLoading: isMoving }] = useReschedulePracticeLessonMutation();
  const [cancelLesson, { isLoading: isCancelling }] = useCancelPracticeLessonMutation();
  const [deleteLesson, { isLoading: isDeleting }] = useDeletePracticeLessonMutation();
  const [confirmLesson, { isLoading: isConfirming }] = useConfirmPracticeLessonMutation();
  const [rejectLesson, { isLoading: isRejecting }] = useRejectPracticeLessonMutation();

  const items = mergePracticeLessons(historyQuery.data?.items ?? [], upcoming.data?.items ?? []);
  const timezone = data?.timezone ?? 'Europe/Kyiv';
  const freeSlots = items.filter(isOpenPracticeSlot).sort(compareByStart);
  const scheduled = items
    .filter((lesson) => lesson.status === 'SCHEDULED' && lesson.student)
    .sort(compareByStart);
  const history = items
    .filter((lesson) => lesson.status !== 'SCHEDULED')
    .sort((left, right) => compareByStart(right, left));

  useEffect(() => {
    if (!focusLessonId) return;
    const lesson = items.find((item) => item.id === focusLessonId);
    if (!lesson) return;
    setDetails(lesson);
    if (isOpenPracticeSlot(lesson)) setTab('free');
    else if (lesson.status === 'SCHEDULED' && lesson.student) setTab('scheduled');
    else setTab('history');
  }, [focusLessonId, items]);

  const closeDetails = () => {
    setDetails(null);
    if (!searchParams.get('lesson')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('lesson');
    setSearchParams(next, { replace: true });
  };

  const completedMinutesFor = (lesson: PracticeLesson | null) => {
    if (!lesson?.student) return undefined;
    return items
      .filter((item) => item.student?.id === lesson.student?.id && item.status === 'COMPLETED')
      .reduce((sum, item) => sum + item.durationMin, 0);
  };

  const confirmBooking = (lesson: PracticeLesson) => {
    modal.confirm({
      title: 'Підтвердити бронювання?',
      content: 'Студент отримає підтверджене практичне заняття.',
      okText: 'Підтвердити',
      cancelText: 'Назад',
      onOk: async () => {
        try {
          await confirmLesson(lesson.id).unwrap();
          message.success('Бронювання підтверджено');
        } catch (error: unknown) {
          message.error(getApiErrorMessage(error, 'Не вдалося підтвердити бронювання'));
        }
      },
    });
  };

  const removeLesson = (lesson: PracticeLesson) => {
    modal.confirm({
      title: 'Видалити заняття?',
      content: 'Цю дію не можна скасувати.',
      okText: 'Видалити',
      okButtonProps: { danger: true, loading: isDeleting },
      cancelText: 'Назад',
      onOk: async () => {
        try {
          await deleteLesson(lesson.id).unwrap();
          message.success('Заняття видалено');
        } catch (error: unknown) {
          message.error(getApiErrorMessage(error, 'Не вдалося видалити заняття'));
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

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити практичні заняття"
        action={
          <Button type="link" size="small" onClick={() => void refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  const manageHandlers = {
    onDetails: setDetails,
    onEdit: setEditing,
    onReschedule: (lesson: PracticeLesson) => {
      setActionError(null);
      setMoving(lesson);
    },
    onCancel: setCancelling,
    onDelete: removeLesson,
    onConfirm: confirmBooking,
    onReject: setRejecting,
  };

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0 }}>
            Практичні заняття
          </Title>
          <Text type="secondary">
            Інструктор задає робочий графік, студент сам записується на вільний час, інструктор підтверджує.
            «Призначити вручну» — якщо заняття треба поставити поза графіком.
          </Text>
        </Flex>
        <Flex gap={8} wrap>
          <Button onClick={() => navigate('/admin/instructor-schedule')}>
            Графік інструкторів
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCreateOpen(true)}>
            Призначити вручну
          </Button>
        </Flex>
      </Flex>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: 'free',
            label: `Без студента (${freeSlots.length})`,
            children: (
              <PracticeAdminTable
                lessons={freeSlots}
                timezone={timezone}
                mode="manage"
                emptyText="Порожньо. Вільний час студент бачить у графіку інструктора і записується сам."
                {...manageHandlers}
              />
            ),
          },
          {
            key: 'scheduled',
            label: `Заплановані (${scheduled.length})`,
            children: (
              <PracticeAdminTable
                lessons={scheduled}
                timezone={timezone}
                mode="manage"
                emptyText="Запланованих занять немає"
                {...manageHandlers}
              />
            ),
          },
          {
            key: 'history',
            label: 'Історія',
            children: (
              <PracticeAdminTable
                lessons={history}
                timezone={timezone}
                mode="history"
                emptyText="Історія практичних занять порожня"
                onDetails={setDetails}
                onDelete={removeLesson}
              />
            ),
          },
        ]}
      />

      <CreatePracticeSlotModal
        open={isCreateOpen}
        isSending={isCreating}
        timezone={timezone}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={async (body) => {
          try {
            await createSlot(body).unwrap();
            message.success('Практичне заняття призначено');
            setIsCreateOpen(false);
          } catch (error: unknown) {
            const parsed = readLessonActionError(error, 'Не вдалося призначити заняття');
            message.error(parsed.detail ? `${parsed.title} ${parsed.detail}` : parsed.title);
          }
        }}
      />

      <EditPracticeSlotModal
        lesson={editing}
        isSending={isSaving}
        onClose={() => setEditing(null)}
        onSubmit={async (body) => {
          if (!editing) return;
          try {
            await updateLesson({ id: editing.id, body }).unwrap();
            message.success('Заняття збережено');
            setEditing(null);
          } catch (error: unknown) {
            const parsed = readLessonActionError(error, 'Не вдалося зберегти заняття');
            message.error(parsed.detail ? `${parsed.title} ${parsed.detail}` : parsed.title);
          }
        }}
      />

      <RescheduleLessonModal
        open={Boolean(moving)}
        isSending={isMoving}
        timezone={timezone}
        scheduledAt={moving?.scheduledAt}
        durationMin={moving?.durationMin}
        error={actionError}
        onClose={() => {
          setMoving(null);
          setActionError(null);
        }}
        onSubmit={async (body) => {
          if (!moving) return;
          try {
            await rescheduleLesson({ id: moving.id, body }).unwrap();
            message.success('Заняття перенесено');
            setMoving(null);
            setActionError(null);
          } catch (error: unknown) {
            setActionError(readLessonActionError(error, 'Не вдалося перенести заняття'));
          }
        }}
      />

      <CancelLessonModal
        open={Boolean(cancelling)}
        isSending={isCancelling}
        onClose={() => setCancelling(null)}
        onSubmit={async (reason) => {
          if (!cancelling) return;
          try {
            await cancelLesson({ id: cancelling.id, body: { reason } }).unwrap();
            message.success('Заняття скасовано');
            setCancelling(null);
          } catch (error: unknown) {
            message.error(getApiErrorMessage(error, 'Не вдалося скасувати заняття'));
          }
        }}
      />

      <CancelLessonModal
        open={Boolean(rejecting)}
        isSending={isRejecting || isConfirming}
        title="Відхилити бронювання"
        onClose={() => setRejecting(null)}
        onSubmit={async (reason) => {
          if (!rejecting) return;
          try {
            await rejectLesson({ id: rejecting.id, body: { reason } }).unwrap();
            message.success('Бронювання відхилено');
            setRejecting(null);
          } catch (error: unknown) {
            message.error(getApiErrorMessage(error, 'Не вдалося відхилити бронювання'));
          }
        }}
      />

      <PracticeDetailsModal
        lesson={details}
        timezone={timezone}
        completedMinutes={completedMinutesFor(details)}
        onClose={closeDetails}
      />
    </Flex>
  );
};
