import { baseApi } from '@/store/api/baseApi';

export type LessonStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type LessonConflictResource =
  | 'TEACHER'
  | 'INSTRUCTOR'
  | 'GROUP'
  | 'CAR'
  | 'STUDENT'
  | 'CLASSROOM';
export type PracticeBookingStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | string;

export interface LessonPerson {
  id: string;
  firstName: string;
  lastName: string;
}

export interface LessonConflict {
  resource: LessonConflictResource;
  resourceId: string;
  lessonType: 'THEORY' | 'PRACTICE';
  lessonId: string;
  scheduledAt: string;
  endsAt: string;
}

export interface UpdateTheoryLessonRequest {
  topic?: string;
  durationMin?: number;
  courseLessonId?: string | null;
}

export interface RescheduleLessonRequest {
  scheduledAt: string;
  durationMin?: number;
}

export interface UpdatePracticeLessonRequest {
  durationMin?: number;
  instructorId?: string;
  carId?: string;
  meetingPlace?: string;
}

export interface CreateTheoryLessonRequest {
  groupId: string;
  topic: string;
  scheduledAt: string;
  durationMin?: number;
  courseLessonId?: string;
  /** Без поля бекенд ставить CLASSROOM і вимагає classroom. */
  delivery?: 'CLASSROOM' | 'ONLINE';
  classroom?: string;
  onlineLink?: string;
}

/**
 * POST /lessons/practice — разове призначення ADMIN поза звичайним флоу.
 * Звичайні слоти: PUT working-hours → студент book → інструктор confirm.
 */
export interface CreatePracticeSlotRequest {
  studentId: string;
  scheduledAt: string;
  meetingPlace: string;
  durationMin?: number;
  instructorId?: string;
  carId?: string;
}

export type PracticeCancelReason = 'CAR_BREAKDOWN' | 'VENUE_PROBLEM' | 'OTHER';

export interface CancelLessonRequest {
  reason?: string;
  cancelReason?: PracticeCancelReason;
}

export interface BookPracticeLessonRequest {
  scheduledAt: string;
  meetingPlace?: string;
}

export interface PracticeLessonOutcomeRequest {
  result: 'COMPLETED' | 'NO_SHOW';
  comment?: string;
}

export interface UpdatePracticeCommentRequest {
  comment: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
}

export interface UpdateLessonAttendanceRequest {
  records: AttendanceRecord[];
}

export interface TheoryLesson {
  id: string;
  type: 'THEORY';
  status: LessonStatus;
  topic: string;
  scheduledAt: string;
  endsAt: string;
  durationMin: number;
  group: { id: string; name: string };
  teacher: LessonPerson;
  courseLesson?: {
    id: string;
    title: string;
    courseId?: string;
    chapterId?: string;
  } | null;
  classroom?: string | null;
  onlineLink?: string | null;
  updatedAt?: string;
}

export interface PracticeCancellation {
  by?: 'STUDENT' | 'ADMIN' | 'INSTRUCTOR' | string;
  reason?: string | null;
}

export interface PracticeCarSummary {
  id: string;
  plateNumber: string;
  category: string;
  transmission: 'MANUAL' | 'AUTOMATIC';
}

export interface PracticeLesson {
  id: string;
  type: 'PRACTICE';
  status: LessonStatus;
  scheduledAt: string;
  endsAt: string;
  durationMin: number;
  instructor: LessonPerson;
  student: LessonPerson | null;
  car: PracticeCarSummary | null;
  meetingPlace?: string | null;
  bookingStatus?: PracticeBookingStatus | null;
  comment?: string | null;
  instructorComment?: string | null;
  cancelReason?: string | null;
  cancellation?: PracticeCancellation | null;
  updatedAt?: string;
}

export type ScheduleLessonItem = TheoryLesson | PracticeLesson;

export interface PersonalSchedule {
  from: string;
  to: string;
  timezone: string;
  items: ScheduleLessonItem[];
}

export interface PracticeLessonList {
  from: string;
  to: string;
  timezone: string;
  items: PracticeLesson[];
}

export interface TheoryLessonList {
  from: string;
  to: string;
  timezone: string;
  items: TheoryLesson[];
}

export interface AvailablePracticeSlot {
  id?: string;
  scheduledAt: string;
  endsAt: string;
  durationMin: number;
  meetingPlace?: string | null;
  instructor: LessonPerson;
  car: PracticeCarSummary;
}

export interface AvailablePracticeSlots {
  from: string;
  to: string;
  timezone: string;
  durationMin: number;
  activeLesson: PracticeLesson | null;
  items: AvailablePracticeSlot[];
}

export interface PracticeProgress {
  studentId: string;
  completedLessons: number;
  completedMinutes: number;
  scheduledMinutes?: number;
  noShows: number;
  cancelled: number;
  upcoming: number;
  awaitingOutcome: number;
  lastCompletedAt: string | null;
}

export interface LessonAttendanceStudent {
  id: string;
  firstName: string;
  lastName: string;
  enrollmentStatus: 'ACTIVE' | 'COMPLETED' | 'DROPPED' | null;
  attendance: {
    status: AttendanceStatus;
    markedAt: string;
  } | null;
}

export interface LessonAttendance {
  lesson: TheoryLesson;
  editable: boolean;
  students: LessonAttendanceStudent[];
}

export interface TheoryLessonContent {
  lessonId: string;
  lessonStatus: LessonStatus;
  courseId: string;
  courseLessonId: string;
  chapterId: string;
  title: string;
  description: string | null;
  position: number;
  materials: Array<{ id: string; title: string; type?: string; url?: string | null; content?: string | null }>;
}

export interface ScheduleQuery {
  from?: string;
  to?: string;
  groupId?: string;
  includeCancelled?: boolean;
  type?: 'THEORY' | 'PRACTICE';
  instructorId?: string;
  studentId?: string;
  confirmationStatus?: string;
}

const cleanParams = (query?: ScheduleQuery) =>
  Object.fromEntries(
    Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  );

/** Backend може віддати items | lessons | масив — нормалізуємо до { items }. */
const normalizeLessonList = <T,>(
  response: unknown,
  fallbackTimezone = 'Europe/Kyiv',
): { from: string; to: string; timezone: string; items: T[] } => {
  if (Array.isArray(response)) {
    return { from: '', to: '', timezone: fallbackTimezone, items: response as T[] };
  }
  const data = (response ?? {}) as Record<string, unknown>;
  const rawItems = data.items ?? data.lessons ?? data.data;
  const items = Array.isArray(rawItems) ? (rawItems as T[]) : [];
  return {
    from: typeof data.from === 'string' ? data.from : '',
    to: typeof data.to === 'string' ? data.to : '',
    timezone: typeof data.timezone === 'string' ? data.timezone : fallbackTimezone,
    items,
  };
};

export const lessonsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyLessons: builder.query<PersonalSchedule, ScheduleQuery | void>({
      query: (query) => ({
        url: 'lessons/me',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: ['Lesson', 'Schedule'],
    }),

    getTheoryLessons: builder.query<TheoryLessonList, ScheduleQuery | void>({
      query: (query) => {
        // Swagger: theory list не приймає includeCancelled/type — інакше 400 «невідомий параметр».
        // Без параметрів API і так повертає всі заняття, зокрема скасовані.
        const { includeCancelled: _ignoredCancelled, type: _ignoredType, ...rest } = query ?? {};
        return {
          url: 'lessons/theory',
          params: cleanParams(rest),
        };
      },
      transformResponse: (response: unknown) => normalizeLessonList<TheoryLesson>(response),
      providesTags: ['Lesson', 'Schedule'],
    }),

    createTheoryLesson: builder.mutation<TheoryLesson, CreateTheoryLessonRequest>({
      query: (body) => ({
        url: 'lessons/theory',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Lesson', 'Schedule', 'Dashboard'],
    }),

    createPracticeSlot: builder.mutation<PracticeLesson, CreatePracticeSlotRequest>({
      query: (body) => ({
        url: 'lessons/practice',
        method: 'POST',
        body: Object.fromEntries(
          Object.entries(body).filter(([, value]) => value !== undefined && value !== null),
        ),
      }),
      invalidatesTags: ['Lesson', 'Schedule', 'Dashboard'],
    }),

    getPracticeLessons: builder.query<PracticeLessonList, ScheduleQuery | void>({
      query: (query) => ({
        url: 'lessons/practice',
        params: cleanParams(query ?? undefined),
      }),
      transformResponse: (response: unknown) => normalizeLessonList<PracticeLesson>(response),
      providesTags: ['Lesson', 'Schedule'],
    }),

    updateTheoryLesson: builder.mutation<TheoryLesson, { id: string; body: UpdateTheoryLessonRequest }>({
      query: ({ id, body }) => ({
        url: `lessons/theory/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    deleteTheoryLesson: builder.mutation<void, string>({
      query: (id) => ({
        url: `lessons/theory/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    rescheduleTheoryLesson: builder.mutation<
      TheoryLesson,
      { id: string; body: RescheduleLessonRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/theory/${id}/reschedule`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    cancelTheoryLesson: builder.mutation<TheoryLesson, { id: string; body?: CancelLessonRequest }>({
      query: ({ id, body }) => ({
        url: `lessons/theory/${id}/cancel`,
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    getTheoryLessonContent: builder.query<TheoryLessonContent, string>({
      query: (id) => `lessons/theory/${id}/content`,
      providesTags: ['Lesson'],
    }),

    getTheoryAttendance: builder.query<LessonAttendance, string>({
      query: (id) => `lessons/theory/${id}/attendance`,
      providesTags: ['Lesson'],
    }),

    updateTheoryAttendance: builder.mutation<
      LessonAttendance,
      { id: string; body: UpdateLessonAttendanceRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/theory/${id}/attendance`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Lesson'],
    }),

    updatePracticeLesson: builder.mutation<
      PracticeLesson,
      { id: string; body: UpdatePracticeLessonRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/practice/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    deletePracticeLesson: builder.mutation<void, string>({
      query: (id) => ({
        url: `lessons/practice/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    reschedulePracticeLesson: builder.mutation<
      PracticeLesson,
      { id: string; body: RescheduleLessonRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/practice/${id}/reschedule`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    cancelPracticeLesson: builder.mutation<
      PracticeLesson,
      { id: string; body?: CancelLessonRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/practice/${id}/cancel`,
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: ['Dashboard', 'Lesson', 'Schedule'],
    }),

    getPracticeProgress: builder.query<PracticeProgress, void>({
      query: () => 'lessons/practice/progress',
      providesTags: ['Lesson'],
    }),

    getAvailablePracticeSlots: builder.query<AvailablePracticeSlots, ScheduleQuery | void>({
      query: (query) => ({
        url: 'lessons/practice/available',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: ['Lesson', 'Schedule'],
    }),

    bookPracticeLesson: builder.mutation<PracticeLesson, BookPracticeLessonRequest>({
      query: (body) => ({
        url: 'lessons/practice/book',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Lesson', 'Schedule', 'Dashboard'],
    }),

    bookPracticeSlot: builder.mutation<PracticeLesson, string>({
      query: (id) => ({
        url: `lessons/practice/${id}/book`,
        method: 'POST',
      }),
      invalidatesTags: ['Lesson', 'Schedule', 'Dashboard'],
    }),

    confirmPracticeLesson: builder.mutation<PracticeLesson, string>({
      query: (id) => ({
        url: `lessons/practice/${id}/confirm`,
        method: 'POST',
      }),
      invalidatesTags: ['Lesson', 'Schedule', 'Dashboard'],
    }),

    rejectPracticeLesson: builder.mutation<
      PracticeLesson,
      { id: string; body?: CancelLessonRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/practice/${id}/reject`,
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: ['Lesson', 'Schedule', 'Dashboard'],
    }),

    recordPracticeOutcome: builder.mutation<
      PracticeLesson,
      { id: string; body: PracticeLessonOutcomeRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/practice/${id}/outcome`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Lesson', 'Schedule', 'Dashboard'],
    }),

    updatePracticeComment: builder.mutation<
      PracticeLesson,
      { id: string; body: UpdatePracticeCommentRequest }
    >({
      query: ({ id, body }) => ({
        url: `lessons/practice/${id}/comment`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Lesson', 'Schedule'],
    }),
  }),
});

export const {
  useGetMyLessonsQuery,
  useGetTheoryLessonsQuery,
  useCreateTheoryLessonMutation,
  useCreatePracticeSlotMutation,
  useGetPracticeLessonsQuery,
  useUpdateTheoryLessonMutation,
  useDeleteTheoryLessonMutation,
  useRescheduleTheoryLessonMutation,
  useCancelTheoryLessonMutation,
  useGetTheoryLessonContentQuery,
  useGetTheoryAttendanceQuery,
  useUpdateTheoryAttendanceMutation,
  useUpdatePracticeLessonMutation,
  useDeletePracticeLessonMutation,
  useReschedulePracticeLessonMutation,
  useCancelPracticeLessonMutation,
  useGetPracticeProgressQuery,
  useGetAvailablePracticeSlotsQuery,
  useBookPracticeLessonMutation,
  useBookPracticeSlotMutation,
  useConfirmPracticeLessonMutation,
  useRejectPracticeLessonMutation,
  useRecordPracticeOutcomeMutation,
  useUpdatePracticeCommentMutation,
} = lessonsApi;
