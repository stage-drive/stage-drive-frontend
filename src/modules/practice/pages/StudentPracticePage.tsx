import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Flex,
  Select,
  Skeleton,
  Tabs,
  Tag,
  Typography,
} from 'antd';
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
  const bookedDays = useMemo(
    () => new Set(upcoming.map((lesson) => practiceDateKey(lesson.scheduledAt, timezone))),
    [upcoming, timezone],
  );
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
  const bookableDates = useMemo(
    () => dates.filter((date) => !bookedDays.has(date)),
    [dates, bookedDays],
  );
  const activeDate =
    selectedDate && bookableDates.includes(selectedDate)
      ? selectedDate
      : bookableDates[0];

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
      <Card size="small">
        <Skeleton active paragraph={{ rows: 4 }} />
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
    if (bookedDays.has(practiceDateKey(selectedSlot.scheduledAt, timezone))) {
      message.warning(PRACTICE_MESSAGES.dayAlreadyBooked);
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
    <Flex vertical gap={12}>
      <Flex align="baseline" justify="space-between" gap={12} wrap>
        <Flex vertical gap={2}>
          <Title level={3} style={{ margin: 0 }}>
            Практичні заняття
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {profile?.car
              ? `Авто: ${profile.car.plateNumber} · ${profile.car.category} · ${TRANSMISSION_LABELS[profile.car.transmission]} · інструктора призначає адмін`
              : 'Показано заняття за ±62 дні · інструктора й авто призначає адмін'}
          </Text>
        </Flex>
      </Flex>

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
        size="small"
        items={[
          {
            key: 'slots',
            label: `Доступні слоти${visibleSlots.length ? ` (${visibleSlots.length})` : ''}`,
            children: bookingOpen ? (
              <SlotsPanel
                loading={slotsLoading}
                isError={slotsError}
                onRetry={() => void refetchSlots()}
                dateOptions={dates.map((date) => {
                  const booked = bookedDays.has(date);
                  const label = formatPracticeDate(
                    slotsByDate.get(date)?.[0]?.scheduledAt ?? `${date}T12:00:00Z`,
                    timezone,
                  );
                  return {
                    value: date,
                    label: booked ? `${label} · уже є запис` : label,
                    disabled: booked,
                  };
                })}
                timezone={timezone}
                selectedDate={activeDate}
                onSelectDate={setSelectedDate}
                slots={daySlots}
                completedMinutes={completedMinutes}
                bookedDays={bookedDays}
                onBook={setSelectedSlot}
              />
            ) : (
              <Empty description="Запис на практику зараз закритий" />
            ),
          },
          {
            key: 'mine',
            label: `Мої заняття${upcoming.length ? ` (${upcoming.length})` : ''}`,
            children: lessonsError ? (
              <LoadError title="Не вдалося завантажити заняття" onRetry={() => void refetchLessons()} />
            ) : upcoming.length === 0 ? (
              <Empty description="Запланованих практичних занять немає" />
            ) : (
              <div style={practiceCardsGridStyle}>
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
                            size="small"
                            block
                            loading={isCancelling}
                            onClick={() => void cancelOwnLesson(lesson)}
                          >
                            Скасувати
                          </Button>
                        ) : (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {PRACTICE_MESSAGES.cancelTooLate}
                          </Text>
                        )
                      }
                    />
                  );
                })}
              </div>
            ),
          },
          {
            key: 'history',
            label: `Історія${history.length ? ` (${history.length})` : ''}`,
            children: lessonsError ? (
              <LoadError title="Не вдалося завантажити історію" onRetry={() => void refetchLessons()} />
            ) : history.length === 0 ? (
              <Empty description="Історія практичних занять порожня" />
            ) : (
              <div style={practiceCardsGridStyle}>
                {history.map((lesson) => (
                  <PracticeLessonCard
                    key={lesson.id}
                    lesson={lesson}
                    timezone={timezone}
                    showStudent={false}
                    highlighted={lesson.id === focusLessonId}
                  />
                ))}
              </div>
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

const practiceCardsGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
  gap: 12,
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
  bookedDays,
  onBook,
}: {
  loading: boolean;
  isError: boolean;
  onRetry: () => void;
  dateOptions: Array<{ value: string; label: string; disabled?: boolean }>;
  timezone: string;
  selectedDate?: string;
  onSelectDate: (date: string) => void;
  slots: AvailablePracticeSlot[];
  completedMinutes: number;
  bookedDays: Set<string>;
  onBook: (slot: AvailablePracticeSlot) => void;
}) => {
  if (loading) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (isError) return <LoadError title="Не вдалося завантажити вільні слоти" onRetry={onRetry} />;
  if (dateOptions.length === 0) return <Empty description="Немає вільних слотів" />;

  const dayBooked = selectedDate ? bookedDays.has(selectedDate) : false;

  return (
    <Flex vertical gap={12}>
      <Select
        size="middle"
        style={{ maxWidth: 320 }}
        value={selectedDate}
        onChange={onSelectDate}
        options={dateOptions}
        placeholder="Оберіть дату"
      />
      {dayBooked ? (
        <Alert type="info" showIcon title={PRACTICE_MESSAGES.dayAlreadyBooked} />
      ) : slots.length === 0 ? (
        <Empty description="Немає вільних слотів на цю дату" />
      ) : (
        <div style={practiceCardsGridStyle}>
          {slots.map((slot) => {
            const fits = slotFitsPracticeNorm(completedMinutes, slot.durationMin);
            const sameDayBooked = bookedDays.has(
              practiceDateKey(slot.scheduledAt, timezone),
            );
            const disabledReason = sameDayBooked
              ? PRACTICE_MESSAGES.dayAlreadyBooked
              : fits
                ? null
                : slotTooLongMessage(completedMinutes);
            return (
              <PracticeSlotCard
                key={`${slot.id ?? slot.scheduledAt}-${slot.car.id}`}
                slot={slot}
                timezone={timezone}
                disabledReason={disabledReason}
                onBook={() => onBook(slot)}
              />
            );
          })}
        </div>
      )}
    </Flex>
  );
};

const PracticeSlotCard = ({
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
  <Card
    size="small"
    hoverable={!disabledReason}
    styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', gap: 10 } }}
    style={{ height: '100%' }}
  >
    <Flex vertical gap={8} style={{ flex: 1 }}>
      <Flex align="center" justify="space-between" gap={8}>
        <Text strong style={{ fontSize: 16 }}>
          {formatPracticeClock(slot.scheduledAt, timezone)}–
          {formatPracticeClock(slot.endsAt, timezone)}
        </Text>
        <Tag style={{ marginInlineEnd: 0 }}>{formatDuration(slot.durationMin)}</Tag>
      </Flex>
      <Flex vertical gap={2}>
        <Text>{`${slot.instructor.lastName} ${slot.instructor.firstName}`}</Text>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {`${slot.car.plateNumber} · ${slot.car.category} · ${TRANSMISSION_LABELS[slot.car.transmission]}`}
        </Text>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {slot.meetingPlace?.trim() || 'Місце зустрічі не вказано'}
        </Text>
      </Flex>
      {disabledReason ? (
        <Text type="warning" style={{ fontSize: 12 }}>
          {disabledReason}
        </Text>
      ) : null}
    </Flex>
    <Button type="primary" block disabled={Boolean(disabledReason)} onClick={onBook}>
      Записатися
    </Button>
  </Card>
);
