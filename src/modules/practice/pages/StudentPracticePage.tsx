import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Card, Empty, Flex, Select, Skeleton, Tabs, Typography } from 'antd';
import { BookPracticeModal } from '@/modules/practice/components/BookPracticeModal';
import { PracticeLessonCard } from '@/modules/practice/components/PracticeLessonCard';
import { PracticeProgressCard } from '@/modules/practice/components/PracticeProgressCard';
import { PRACTICE_MESSAGES } from '@/modules/practice/constants';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import {
  canBookPractice,
  compareByStart,
  formatDuration,
  formatPracticeClock,
  formatPracticeDate,
  hasPracticeAdmission,
  isAtLeastTwoHoursAway,
  isPracticeNormReached,
  mergePracticeLessons,
  practiceDateKey,
  readBookError,
  readStudentCancelError,
  recentPracticeQuery,
  slotFitsPracticeNorm,
  slotTooLongMessage,
  upcomingPracticeQuery,
  upcomingSlotsQuery,
} from '@/modules/practice/utils/practiceRules';
import { useGetMyStudentProfileQuery } from '@/store/api/endpoints/studentsApi';
import {
  useBookPracticeLessonMutation,
  useBookPracticeSlotMutation,
  useCancelPracticeLessonMutation,
  useGetAvailablePracticeSlotsQuery,
  useGetMyLessonsQuery,
  useGetPracticeProgressQuery,
  type AvailablePracticeSlot,
  type PracticeLesson,
} from '@/store/api/endpoints/lessonsApi';

const { Text, Title } = Typography;

const upcomingRange = upcomingPracticeQuery();
const historyRange = recentPracticeQuery();
const slotRange = upcomingSlotsQuery();

export const StudentPracticePage = () => {
  const { message } = App.useApp();
  const { data: card, isLoading: profileLoading } = useGetMyStudentProfileQuery();
  const profile = card?.student;
  const admitted = hasPracticeAdmission(profile);
  const { data: progress, isLoading: progressLoading } = useGetPracticeProgressQuery(undefined, {
    skip: !admitted,
  });
  const upcomingLessons = useGetMyLessonsQuery(upcomingRange, { skip: !admitted });
  const historyLessons = useGetMyLessonsQuery(historyRange, { skip: !admitted });
  const lessonsData = upcomingLessons.data ?? historyLessons.data;
  const lessonsLoading =
    !lessonsData && (upcomingLessons.isLoading || historyLessons.isLoading);
  const lessonsError = !lessonsData && (upcomingLessons.isError || historyLessons.isError);
  const refetchLessons = () => {
    void upcomingLessons.refetch();
    void historyLessons.refetch();
  };
  const {
    data: slots,
    isLoading: slotsLoading,
    isError: slotsError,
    refetch: refetchSlots,
  } = useGetAvailablePracticeSlotsQuery(slotRange, { skip: !admitted });
  const [bookLesson, { isLoading: isBookingTime }] = useBookPracticeLessonMutation();
  const [bookSlot, { isLoading: isBookingSlot }] = useBookPracticeSlotMutation();
  const [cancelLesson, { isLoading: isCancelling }] = useCancelPracticeLessonMutation();
  const [searchParams] = useSearchParams();
  const focusLessonId = searchParams.get('lesson');
  const [tab, setTab] = useState('slots');
  const [selectedSlot, setSelectedSlot] = useState<AvailablePracticeSlot | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>();

  const practiceLessons = useMemo(() => {
    const onlyPractice = (items: Array<{ type: string }> | undefined) =>
      (items ?? []).filter((item): item is PracticeLesson => item.type === 'PRACTICE');
    return mergePracticeLessons(
      onlyPractice(historyLessons.data?.items),
      onlyPractice(upcomingLessons.data?.items),
    );
  }, [historyLessons.data, upcomingLessons.data]);
  const upcoming = useMemo(
    () => practiceLessons.filter((lesson) => lesson.status === 'SCHEDULED').sort(compareByStart),
    [practiceLessons],
  );
  const history = useMemo(
    () =>
      practiceLessons
        .filter((lesson) => lesson.status !== 'SCHEDULED')
        .sort((left, right) => compareByStart(right, left)),
    [practiceLessons],
  );
  const completedMinutes =
    progress?.completedMinutes ??
    practiceLessons
      .filter((lesson) => lesson.status === 'COMPLETED')
      .reduce((sum, lesson) => sum + lesson.durationMin, 0);
  const scheduledMinutes =
    progress?.scheduledMinutes ??
    upcoming.reduce((sum, lesson) => sum + lesson.durationMin, 0);
  const cancelled =
    progress?.cancelled ?? practiceLessons.filter((lesson) => lesson.status === 'CANCELLED').length;
  const noShows =
    progress?.noShows ?? practiceLessons.filter((lesson) => lesson.status === 'NO_SHOW').length;
  const finished = isPracticeNormReached(completedMinutes);
  const paymentBlocked = card?.paymentStatus === 'NOT_PAID';
  const bookingOpen = canBookPractice(profile, card?.status) && !finished && !paymentBlocked;
  const timezone = slots?.timezone ?? lessonsData?.timezone ?? 'Europe/Kyiv';
  const visibleSlots = useMemo(
    () =>
      (slots?.items ?? [])
        .filter((slot) => isAtLeastTwoHoursAway(slot.scheduledAt))
        .sort(compareByStart),
    [slots],
  );
  const slotsByDate = useMemo(() => {
    const grouped = new Map<string, AvailablePracticeSlot[]>();
    for (const slot of visibleSlots) {
      const key = practiceDateKey(slot.scheduledAt, timezone);
      grouped.set(key, [...(grouped.get(key) ?? []), slot]);
    }
    return grouped;
  }, [timezone, visibleSlots]);
  const dates = useMemo(() => [...slotsByDate.keys()], [slotsByDate]);
  const activeDate = selectedDate && dates.includes(selectedDate) ? selectedDate : dates[0];

  const pageLoading = profileLoading || (admitted && (lessonsLoading || progressLoading));

  useEffect(() => {
    if (!focusLessonId || pageLoading) return;
    const lesson = practiceLessons.find((item) => item.id === focusLessonId);
    if (!lesson) return;
    setTab(lesson.status === 'SCHEDULED' ? 'mine' : 'history');
  }, [focusLessonId, pageLoading, practiceLessons]);

  useEffect(() => {
    if (!focusLessonId || pageLoading) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`practice-lesson-${focusLessonId}`)?.scrollIntoView({
        block: 'center',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusLessonId, pageLoading, practiceLessons, tab]);

  if (pageLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (!admitted) {
    return <Alert type="info" showIcon title={PRACTICE_MESSAGES.noAccess} />;
  }

  const daySlots = activeDate ? (slotsByDate.get(activeDate) ?? []) : [];
  const isBooking = isBookingTime || isBookingSlot;

  const confirmBooking = async () => {
    if (!selectedSlot) return;
    if (!isAtLeastTwoHoursAway(selectedSlot.scheduledAt)) {
      message.warning('Записатися можна лише за 2 години або більше до початку слоту');
      setSelectedSlot(null);
      return;
    }
    try {
      if (selectedSlot.id) {
        await bookSlot(selectedSlot.id).unwrap();
      } else {
        await bookLesson({
          scheduledAt: selectedSlot.scheduledAt,
          meetingPlace: selectedSlot.meetingPlace ?? undefined,
        }).unwrap();
      }
      message.success('Вас записано на практичне заняття');
      setSelectedSlot(null);
    } catch (error: unknown) {
      message.error(readBookError(error));
    }
  };

  const cancelOwnLesson = async (lesson: PracticeLesson) => {
    try {
      await cancelLesson({ id: lesson.id }).unwrap();
      message.success('Заняття скасовано');
    } catch (error: unknown) {
      message.error(readStudentCancelError(error));
    }
  };

  return (
    <Flex vertical gap={16}>
      <Flex vertical gap={4}>
        <Title level={3} style={{ margin: 0 }}>
          Практичні заняття
        </Title>
        <Text type="secondary">Показано заняття за останні 62 дні і на 62 дні наперед.</Text>
      </Flex>

      {profile?.car ? (
        <Text type="secondary">
          Автомобіль:{' '}
          {`${profile.car.plateNumber} · ${profile.car.category} · ${TRANSMISSION_LABELS[profile.car.transmission]}`}
          . Інструктора і автомобіль призначає адміністратор.
        </Text>
      ) : null}

      <PracticeProgressCard
        completedMinutes={completedMinutes}
        scheduledMinutes={scheduledMinutes}
        cancelled={cancelled}
        noShows={noShows}
      />

      {finished ? <Alert type="info" showIcon title={PRACTICE_MESSAGES.practiceCompleted} /> : null}
      {!finished && paymentBlocked ? (
        <Alert type="warning" showIcon title={PRACTICE_MESSAGES.awaitingPayment} />
      ) : null}

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: 'slots',
            label: 'Доступні слоти',
            children: bookingOpen ? (
              <SlotsPanel
                loading={slotsLoading}
                isError={slotsError}
                onRetry={() => void refetchSlots()}
                dateOptions={dates.map((date) => ({
                  value: date,
                  label: formatPracticeDate(slotsByDate.get(date)?.[0]?.scheduledAt ?? `${date}T12:00:00Z`, timezone),
                }))}
                timezone={timezone}
                selectedDate={activeDate}
                onSelectDate={setSelectedDate}
                slots={daySlots}
                completedMinutes={completedMinutes}
                onBook={setSelectedSlot}
              />
            ) : (
              <Empty description="Запис на практику зараз закритий" />
            ),
          },
          {
            key: 'mine',
            label: 'Мої заняття',
            children: lessonsError ? (
              <LoadError title="Не вдалося завантажити заняття" onRetry={() => void refetchLessons()} />
            ) : upcoming.length === 0 ? (
              <Empty description="Запланованих практичних занять немає" />
            ) : (
              <Flex vertical gap={12}>
                {upcoming.map((lesson) => {
                  const canCancel = isAtLeastTwoHoursAway(lesson.scheduledAt);
                  return (
                    <PracticeLessonCard
                      key={lesson.id}
                      lesson={lesson}
                      timezone={timezone}
                      showStudent={false}
                      highlighted={lesson.id === focusLessonId}
                      actions={
                        canCancel ? (
                          <Button
                            danger
                            loading={isCancelling}
                            onClick={() => void cancelOwnLesson(lesson)}
                          >
                            Скасувати
                          </Button>
                        ) : (
                          <Text type="secondary">{PRACTICE_MESSAGES.cancelTooLate}</Text>
                        )
                      }
                    />
                  );
                })}
              </Flex>
            ),
          },
          {
            key: 'history',
            label: 'Історія практики',
            children: lessonsError ? (
              <LoadError title="Не вдалося завантажити історію" onRetry={() => void refetchLessons()} />
            ) : history.length === 0 ? (
              <Empty description="Історія практичних занять порожня" />
            ) : (
              <Flex vertical gap={12}>
                {history.map((lesson) => (
                  <PracticeLessonCard
                    key={lesson.id}
                    lesson={lesson}
                    timezone={timezone}
                    showStudent={false}
                    highlighted={lesson.id === focusLessonId}
                  />
                ))}
              </Flex>
            ),
          },
        ]}
      />

      <BookPracticeModal
        slot={selectedSlot}
        timezone={timezone}
        isSending={isBooking}
        onClose={() => setSelectedSlot(null)}
        onConfirm={() => void confirmBooking()}
      />
    </Flex>
  );
};

const LoadError = ({ title, onRetry }: { title: string; onRetry: () => void }) => (
  <Alert
    type="error"
    showIcon
    title={title}
    action={
      <Button type="link" size="small" onClick={onRetry}>
        Спробувати ще
      </Button>
    }
  />
);

const SlotsPanel = ({
  loading,
  isError,
  onRetry,
  dateOptions,
  timezone,
  selectedDate,
  onSelectDate,
  slots,
  completedMinutes,
  onBook,
}: {
  loading: boolean;
  isError: boolean;
  onRetry: () => void;
  dateOptions: Array<{ value: string; label: string }>;
  timezone: string;
  selectedDate?: string;
  onSelectDate: (date: string) => void;
  slots: AvailablePracticeSlot[];
  completedMinutes: number;
  onBook: (slot: AvailablePracticeSlot) => void;
}) => {
  if (loading) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (isError) return <LoadError title="Не вдалося завантажити вільні слоти" onRetry={onRetry} />;
  if (dateOptions.length === 0) return <Empty description="Немає вільних слотів" />;

  return (
    <Flex vertical gap={16}>
      <Select
        style={{ maxWidth: 360 }}
        value={selectedDate}
        onChange={onSelectDate}
        options={dateOptions}
        placeholder="Оберіть дату"
      />
      {slots.map((slot) => {
        const fits = slotFitsPracticeNorm(completedMinutes, slot.durationMin);
        return (
          <PracticeSlotRow
            key={`${slot.id ?? slot.scheduledAt}-${slot.car.id}`}
            slot={slot}
            timezone={timezone}
            disabledReason={fits ? null : slotTooLongMessage(completedMinutes)}
            onBook={() => onBook(slot)}
          />
        );
      })}
    </Flex>
  );
};

const PracticeSlotRow = ({
  slot,
  timezone,
  disabledReason,
  onBook,
}: {
  slot: AvailablePracticeSlot;
  timezone: string;
  disabledReason: string | null;
  onBook: () => void;
}) => (
  <Card>
    <Flex justify="space-between" gap={12} wrap>
      <Flex vertical gap={4}>
        <Text strong>
          {formatPracticeClock(slot.scheduledAt, timezone)}–{formatPracticeClock(slot.endsAt, timezone)}
        </Text>
        <Text type="secondary">Тривалість: {formatDuration(slot.durationMin)}</Text>
        <Text type="secondary">{`${slot.instructor.lastName} ${slot.instructor.firstName}`}</Text>
        <Text type="secondary">
          {`${slot.car.plateNumber} · ${slot.car.category} · ${TRANSMISSION_LABELS[slot.car.transmission]}`}
        </Text>
        <Text type="secondary">{slot.meetingPlace?.trim() || 'Місце зустрічі не вказано'}</Text>
        {disabledReason ? <Text type="warning">{disabledReason}</Text> : null}
      </Flex>
      <Button type="primary" disabled={Boolean(disabledReason)} onClick={onBook}>
        Записатися
      </Button>
    </Flex>
  </Card>
);
