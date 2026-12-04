import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Card, Empty, Flex, Skeleton, Tabs, Typography } from 'antd';
import { CannotConductModal } from '@/modules/practice/components/CannotConductModal';
import { CompletePracticeModal } from '@/modules/practice/components/CompletePracticeModal';
import { PracticeCommentModal } from '@/modules/practice/components/PracticeCommentModal';
import { PracticeLessonCard } from '@/modules/practice/components/PracticeLessonCard';
import {
  compareByStart,
  mergePracticeLessons,
  recentPracticeQuery,
  upcomingPracticeQuery,
} from '@/modules/practice/utils/practiceRules';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { CancelLessonModal } from '@/modules/schedule/components/CancelLessonModal';
import {
  useCancelPracticeLessonMutation,
  useConfirmPracticeLessonMutation,
  useGetMyLessonsQuery,
  useRecordPracticeOutcomeMutation,
  useRejectPracticeLessonMutation,
  useUpdatePracticeCommentMutation,
  type PracticeLesson,
} from '@/store/api/endpoints/lessonsApi';

const { Text, Title } = Typography;
const upcomingRange = upcomingPracticeQuery();
const historyRange = recentPracticeQuery();

export const InstructorPracticePage = () => {
  const { message, modal } = App.useApp();
  const upcomingQuery = useGetMyLessonsQuery(upcomingRange);
  const historyQuery = useGetMyLessonsQuery(historyRange);
  const data = upcomingQuery.data ?? historyQuery.data;
  const isLoading = !data && (upcomingQuery.isLoading || historyQuery.isLoading);
  const isError = !data && (upcomingQuery.isError || historyQuery.isError);
  const refetch = () => {
    void upcomingQuery.refetch();
    void historyQuery.refetch();
  };
  const [searchParams] = useSearchParams();
  const focusLessonId = searchParams.get('lesson');
  const [tab, setTab] = useState('upcoming');
  const [completing, setCompleting] = useState<PracticeLesson | null>(null);
  const [unable, setUnable] = useState<PracticeLesson | null>(null);
  const [commenting, setCommenting] = useState<PracticeLesson | null>(null);
  const [rejecting, setRejecting] = useState<PracticeLesson | null>(null);

  const [recordOutcome, { isLoading: isSavingOutcome }] = useRecordPracticeOutcomeMutation();
  const [cancelLesson, { isLoading: isCancelling }] = useCancelPracticeLessonMutation();
  const [updateComment, { isLoading: isSavingComment }] = useUpdatePracticeCommentMutation();
  const [confirmLesson, { isLoading: isConfirming }] = useConfirmPracticeLessonMutation();
  const [rejectLesson, { isLoading: isRejecting }] = useRejectPracticeLessonMutation();

  const lessons = useMemo(() => {
    const onlyPractice = (items: Array<{ type: string }> | undefined) =>
      (items ?? []).filter((item): item is PracticeLesson => item.type === 'PRACTICE');
    return mergePracticeLessons(
      onlyPractice(historyQuery.data?.items),
      onlyPractice(upcomingQuery.data?.items),
    ).sort(compareByStart);
  }, [historyQuery.data, upcomingQuery.data]);
  const timezone = data?.timezone ?? 'Europe/Kyiv';
  const upcoming = lessons.filter((lesson) => lesson.status === 'SCHEDULED');
  const history = lessons
    .filter((lesson) => lesson.status !== 'SCHEDULED')
    .sort((left, right) => compareByStart(right, left));

  useEffect(() => {
    if (!focusLessonId || isLoading) return;
    const lesson = lessons.find((item) => item.id === focusLessonId);
    if (!lesson) return;
    setTab(lesson.status === 'SCHEDULED' ? 'upcoming' : 'history');
  }, [focusLessonId, isLoading, lessons]);

  useEffect(() => {
    if (!focusLessonId || isLoading) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`practice-lesson-${focusLessonId}`)?.scrollIntoView({
        block: 'center',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusLessonId, isLoading, lessons, tab]);

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 5 }} />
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

  const markNoShow = (lesson: PracticeLesson) => {
    modal.confirm({
      title: "Студент не з'явився",
      content: 'Години практики не будуть зараховані.',
      okText: 'Зафіксувати неявку',
      okButtonProps: { danger: true },
      cancelText: 'Назад',
      onOk: async () => {
        try {
          await recordOutcome({ id: lesson.id, body: { result: 'NO_SHOW' } }).unwrap();
          message.success('Неявку зафіксовано. Години не зараховано');
        } catch (error: unknown) {
          message.error(getApiErrorMessage(error, 'Не вдалося зафіксувати неявку'));
        }
      },
    });
  };

  const confirmBooking = (lesson: PracticeLesson) => {
    modal.confirm({
      title: 'Підтвердити бронювання?',
      content: 'Студент отримає підтверджене практичне заняття.',
      okText: 'Підтвердити',
      cancelText: 'Назад',
      okButtonProps: { loading: isConfirming },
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

  return (
    <Flex vertical gap={16}>
      <Flex vertical gap={4}>
        <Title level={3} style={{ margin: 0 }}>
          Практичні заняття
        </Title>
        <Text type="secondary">Показано заняття за останні 62 дні і на 62 дні наперед.</Text>
      </Flex>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: 'upcoming',
            label: 'Найближчі',
            children:
              upcoming.length === 0 ? (
                <Empty description="Запланованих занять немає" />
              ) : (
                <Flex vertical gap={12}>
                  {upcoming.map((lesson) => (
                    <PracticeLessonCard
                      key={lesson.id}
                      lesson={lesson}
                      timezone={timezone}
                      highlighted={lesson.id === focusLessonId}
                      actions={
                        <>
                          {lesson.bookingStatus === 'PENDING' && lesson.student ? (
                            <>
                              <Button type="primary" onClick={() => confirmBooking(lesson)}>
                                Підтвердити
                              </Button>
                              <Button danger onClick={() => setRejecting(lesson)}>
                                Відхилити
                              </Button>
                            </>
                          ) : null}
                          {lesson.student && lesson.bookingStatus !== 'PENDING' ? (
                            <>
                              <Button type="primary" onClick={() => setCompleting(lesson)}>
                                Завершити заняття
                              </Button>
                              <Button danger onClick={() => markNoShow(lesson)}>
                                Студент не з'явився
                              </Button>
                            </>
                          ) : null}
                          <Button onClick={() => setUnable(lesson)}>Не можу провести заняття</Button>
                          <Button onClick={() => setCommenting(lesson)}>Коментар</Button>
                        </>
                      }
                    />
                  ))}
                </Flex>
              ),
          },
          {
            key: 'history',
            label: 'Історія занять',
            children:
              history.length === 0 ? (
                <Empty description="Історія занять порожня" />
              ) : (
                <Flex vertical gap={12}>
                  {history.map((lesson) => (
                    <PracticeLessonCard
                    key={lesson.id}
                    lesson={lesson}
                    timezone={timezone}
                    highlighted={lesson.id === focusLessonId}
                  />
                  ))}
                </Flex>
              ),
          },
        ]}
      />

      <CompletePracticeModal
        open={Boolean(completing)}
        isSending={isSavingOutcome}
        onClose={() => setCompleting(null)}
        onSubmit={async (comment) => {
          if (!completing) return;
          try {
            await recordOutcome({
              id: completing.id,
              body: { result: 'COMPLETED', ...(comment ? { comment } : {}) },
            }).unwrap();
            message.success('Заняття проведено. Практичний прогрес оновлено');
            setCompleting(null);
          } catch (error: unknown) {
            message.error(getApiErrorMessage(error, 'Не вдалося завершити заняття'));
          }
        }}
      />

      <CannotConductModal
        open={Boolean(unable)}
        isSending={isCancelling}
        onClose={() => setUnable(null)}
        onSubmit={async (body) => {
          if (!unable) return;
          try {
            await cancelLesson({ id: unable.id, body }).unwrap();
            message.success('Заняття скасовано');
            setUnable(null);
          } catch (error: unknown) {
            message.error(getApiErrorMessage(error, 'Не вдалося скасувати заняття'));
          }
        }}
      />

      <PracticeCommentModal
        open={Boolean(commenting)}
        isSending={isSavingComment}
        onClose={() => setCommenting(null)}
        onSubmit={async (comment) => {
          if (!commenting) return;
          try {
            await updateComment({ id: commenting.id, body: { comment } }).unwrap();
            message.success('Коментар збережено');
            setCommenting(null);
          } catch (error: unknown) {
            message.error(getApiErrorMessage(error, 'Не вдалося зберегти коментар'));
          }
        }}
      />

      <CancelLessonModal
        open={Boolean(rejecting)}
        isSending={isRejecting}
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
    </Flex>
  );
};
