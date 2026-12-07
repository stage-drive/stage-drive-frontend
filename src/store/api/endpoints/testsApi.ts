import { baseApi } from '@/store/api/baseApi';

export type TestStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
export type AttemptStatus = 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED';
export type TestResult = 'PASSED' | 'FAILED';

export interface AnswerOption {
  id: string;
  text: string;
  position: number;
  isCorrect?: boolean;
}

export interface TestQuestion {
  id: string;
  text: string;
  type: QuestionType;
  position: number;
  points: number;
  options: AnswerOption[];
}

export interface TestLessonRef {
  id: string;
  title: string;
  courseId?: string;
  courseName?: string;
  chapterTitle?: string;
}

export interface TheoryTest {
  id: string;
  organizationId?: string;
  courseId?: string;
  lessonId: string;
  courseLessonId?: string;
  lesson?: TestLessonRef | null;
  name: string;
  description?: string | null;
  format?: QuestionType;
  passingScore: number;
  maxAttempts: number;
  timeLimitMinutes?: number | null;
  shuffleQuestions?: boolean;
  publicationStatus?: TestStatus;
  /** Older responses used status instead of publicationStatus. */
  status?: TestStatus;
  createdById?: string;
  questionCount?: number;
  questionsCount?: number;
  questions?: TestQuestion[];
  createdAt?: string;
  updatedAt?: string;
}

export const publicationStatusOf = (test: {
  publicationStatus?: TestStatus | null;
  status?: TestStatus | null;
}): TestStatus => test.publicationStatus ?? test.status ?? 'DRAFT';

export interface TestListResponse {
  tests: TheoryTest[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateTestRequest {
  name: string;
  description?: string;
  lessonId?: string;
  courseId?: string;
  passingScore: number;
  maxAttempts?: number;
  timeLimitMinutes?: number;
  format?: QuestionType;
  shuffleQuestions?: boolean;
}

export interface UpdateTestRequest {
  name?: string;
  description?: string;
  lessonId?: string;
  courseId?: string;
  passingScore?: number;
  maxAttempts?: number;
  timeLimitMinutes?: number;
  format?: QuestionType;
  shuffleQuestions?: boolean;
}

export interface CreateQuestionRequest {
  text: string;
  type: QuestionType;
  options: Array<{ text: string; isCorrect: boolean }>;
}

export interface UpdateQuestionRequest {
  text?: string;
  type?: QuestionType;
  options?: Array<{ id?: string; text: string; isCorrect: boolean }>;
}

export type TestUnavailableReason =
  | 'IN_PROGRESS'
  | 'ALREADY_PASSED'
  | 'ATTEMPTS_EXHAUSTED'
  | 'TEST_UNAVAILABLE'
  | string;

export interface StudentLessonTest {
  id: string;
  name: string;
  description?: string | null;
  lessonId: string;
  courseId?: string;
  passingScore: number;
  maxAttempts: number;
  timeLimitMinutes?: number | null;
  status: TestStatus;
  passed: boolean;
  attemptsUsed: number;
  attemptsLeft: number;
  /** Нормалізовано з nextAttemptAvailable бекенду. */
  canStart: boolean;
  nextAttemptAvailable?: boolean;
  unavailableReason?: TestUnavailableReason | null;
  requiresLessonRetry?: boolean;
  activeAttemptId?: string | null;
  openAttemptId?: string | null;
  lockedNextUntilPassed?: boolean;
  message?: string | null;
  questions?: Array<{
    id: string;
    text: string;
    type: QuestionType;
    position: number;
    points?: number;
    options: Array<{ id: string; text: string; position: number }>;
  }>;
}

/** Бек віддає nextAttemptAvailable / openAttemptId; UI очікує canStart / activeAttemptId. */
export const normalizeStudentLessonTest = (
  raw: StudentLessonTest & Record<string, unknown>,
): StudentLessonTest => {
  const nextAttemptAvailable =
    typeof raw.nextAttemptAvailable === 'boolean'
      ? raw.nextAttemptAvailable
      : Boolean(raw.canStart);
  const openAttemptId =
    (raw.openAttemptId as string | null | undefined) ??
    (raw.activeAttemptId as string | null | undefined) ??
    null;
  const unavailableReason =
    (raw.unavailableReason as TestUnavailableReason | null | undefined) ?? null;
  const requiresLessonRetry =
    Boolean(raw.requiresLessonRetry) ||
    unavailableReason === 'ATTEMPTS_EXHAUSTED' ||
    Boolean(raw.message);

  return {
    ...raw,
    maxAttempts: Number(raw.maxAttempts ?? 3),
    attemptsUsed: Number(raw.attemptsUsed ?? 0),
    attemptsLeft: Number(raw.attemptsLeft ?? 0),
    nextAttemptAvailable,
    canStart: nextAttemptAvailable,
    openAttemptId,
    activeAttemptId: openAttemptId,
    unavailableReason,
    requiresLessonRetry,
  };
};

export interface TestAttempt {
  id: string;
  testId: string;
  testName?: string;
  lessonId?: string;
  courseId?: string;
  studentId: string;
  firstName?: string | null;
  lastName?: string | null;
  groupName?: string | null;
  student?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  attemptNumber: number;
  status: AttemptStatus;
  result?: TestResult | null;
  scorePercent?: number | null;
  earnedPoints?: number | null;
  maxPoints?: number | null;
  correctCount?: number | null;
  totalQuestions?: number | null;
  passingScore?: number | null;
  startedAt: string;
  completedAt?: string | null;
  submittedAt?: string | null;
  expiresAt?: string | null;
  timeLimitMinutes?: number | null;
  questions?: Array<{
    id: string;
    text: string;
    type: QuestionType;
    position: number;
    options: Array<{ id: string; text: string; position: number; isCorrect?: boolean; selected?: boolean }>;
  }>;
  answers?: Array<{ questionId: string; optionIds: string[] }>;
}

export interface TestAttemptList {
  attempts: TestAttempt[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SubmitAttemptRequest {
  answers: Array<{ questionId: string; optionIds: string[] }>;
}

export interface SaveAnswersRequest {
  answers: Array<{ questionId: string; optionIds: string[] }>;
}

export interface CreateOptionRequest {
  text: string;
  isCorrect: boolean;
}

export interface UpdateOptionRequest {
  text?: string;
  isCorrect?: boolean;
}

export interface UpdateTestPublicationRequest {
  publicationStatus: Extract<TestStatus, 'DRAFT' | 'PUBLISHED'>;
}

export interface StudentTestResult {
  testId: string;
  studentId: string;
  passed: boolean;
  attemptsUsed: number;
  attemptsLeft: number;
  canStart: boolean;
  bestScorePercent?: number | null;
  lastAttempt?: TestAttempt | null;
  requiresLessonRetry?: boolean;
}

export interface StaffTestScore {
  attemptId: string;
  status: string;
  score: number;
  passingScore: number;
  submittedAt?: string | null;
}

export interface TestResultsResponse {
  testId?: string;
  results: Array<{
    testId?: string;
    courseId?: string;
    studentId: string;
    firstName?: string | null;
    lastName?: string | null;
    student?: {
      id: string;
      firstName: string;
      lastName: string;
    } | null;
    passingScore?: number;
    maxAttempts?: number;
    attemptsUsed: number;
    attemptsRemaining?: number;
    attemptsLeft?: number;
    passed?: boolean;
    bestScorePercent?: number | null;
    lastCompletedAt?: string | null;
    result?: StaffTestScore | null;
  }>;
}

export interface TestsQuery {
  publicationStatus?: TestStatus;
  lessonId?: string;
  courseId?: string;
}

export interface AttemptsQuery {
  testId?: string;
  studentId?: string;
  groupId?: string;
  status?: AttemptStatus;
  result?: TestResult;
  page?: number;
  limit?: number;
}

const cleanParams = (query?: object) =>
  Object.fromEntries(
    Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  );

export const testsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTests: builder.query<TestListResponse, TestsQuery | void>({
      query: (query) => ({
        url: 'tests',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.tests.map(({ id }) => ({ type: 'Test' as const, id })),
              { type: 'Test', id: 'LIST' },
            ]
          : [{ type: 'Test', id: 'LIST' }],
    }),

    /**
     * TEACHER: GET /tests і GET /courses/{id} дають 403 на поточному бекенді.
     * Поки бекенд не відкриє teacher-доступ — порожній список без заборонених запитів.
     */
    getMyTeachingTests: builder.query<TestListResponse, TestsQuery | void>({
      async queryFn(_query, _api, _extraOptions, baseQuery) {
        const dashResult = await baseQuery('dashboard/teacher');
        if (dashResult.error) {
          return { error: dashResult.error };
        }
        return { data: { tests: [] } };
      },
      providesTags: [{ type: 'Test', id: 'LIST' }],
    }),

    getTest: builder.query<TheoryTest, string>({
      query: (id) => `tests/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Test', id }],
    }),

    createTest: builder.mutation<TheoryTest, CreateTestRequest>({
      query: (body) => ({
        url: 'tests',
        method: 'POST',
        body: {
          ...body,
          maxAttempts: body.maxAttempts ?? 3,
        },
      }),
      invalidatesTags: [{ type: 'Test', id: 'LIST' }],
    }),

    updateTest: builder.mutation<TheoryTest, { id: string; body: UpdateTestRequest }>({
      query: ({ id, body }) => ({
        url: `tests/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Test', id },
        { type: 'Test', id: 'LIST' },
      ],
    }),

    updateTestPublication: builder.mutation<
      TheoryTest,
      { id: string; body: UpdateTestPublicationRequest }
    >({
      query: ({ id, body }) => ({
        url: `tests/${id}/publication`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Test', id },
        { type: 'Test', id: 'LIST' },
        'Course',
      ],
    }),

    publishTest: builder.mutation<TheoryTest, string>({
      query: (id) => ({
        url: `tests/${id}/publication`,
        method: 'PATCH',
        body: { publicationStatus: 'PUBLISHED' },
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Test', id },
        { type: 'Test', id: 'LIST' },
        'Course',
      ],
    }),

    unpublishTest: builder.mutation<TheoryTest, string>({
      query: (id) => ({
        url: `tests/${id}/publication`,
        method: 'PATCH',
        body: { publicationStatus: 'DRAFT' },
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Test', id },
        { type: 'Test', id: 'LIST' },
        'Course',
      ],
    }),

    archiveTest: builder.mutation<TheoryTest, string>({
      query: (id) => ({
        url: `tests/${id}/archive`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Test', id },
        { type: 'Test', id: 'LIST' },
        'Course',
      ],
    }),

    createQuestion: builder.mutation<
      TestQuestion,
      { testId: string; body: CreateQuestionRequest }
    >({
      query: ({ testId, body }) => ({
        url: `tests/${testId}/questions`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { testId }) => [{ type: 'Test', id: testId }],
    }),

    updateQuestion: builder.mutation<
      TestQuestion,
      { testId: string; questionId: string; body: UpdateQuestionRequest }
    >({
      query: ({ testId, questionId, body }) => ({
        url: `tests/${testId}/questions/${questionId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { testId }) => [{ type: 'Test', id: testId }],
    }),

    deleteQuestion: builder.mutation<void, { testId: string; questionId: string }>({
      query: ({ testId, questionId }) => ({
        url: `tests/${testId}/questions/${questionId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { testId }) => [{ type: 'Test', id: testId }],
    }),

    createOption: builder.mutation<
      AnswerOption,
      { testId: string; questionId: string; body: CreateOptionRequest }
    >({
      query: ({ testId, questionId, body }) => ({
        url: `tests/${testId}/questions/${questionId}/options`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { testId }) => [{ type: 'Test', id: testId }],
    }),

    updateOption: builder.mutation<
      AnswerOption,
      {
        testId: string;
        questionId: string;
        optionId: string;
        body: UpdateOptionRequest;
      }
    >({
      query: ({ testId, questionId, optionId, body }) => ({
        url: `tests/${testId}/questions/${questionId}/options/${optionId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { testId }) => [{ type: 'Test', id: testId }],
    }),

    deleteOption: builder.mutation<
      void,
      { testId: string; questionId: string; optionId: string }
    >({
      query: ({ testId, questionId, optionId }) => ({
        url: `tests/${testId}/questions/${questionId}/options/${optionId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { testId }) => [{ type: 'Test', id: testId }],
    }),

    getCurrentTests: builder.query<TestListResponse, void>({
      query: () => 'tests/current',
      providesTags: (result) =>
        result
          ? [
              ...result.tests.map(({ id }) => ({ type: 'Test' as const, id })),
              { type: 'Test', id: 'CURRENT' },
            ]
          : [{ type: 'Test', id: 'CURRENT' }],
    }),

    getTestContent: builder.query<StudentLessonTest, string>({
      query: (testId) => `tests/${testId}/content`,
      providesTags: (_result, _error, testId) => [{ type: 'Test', id: testId }],
    }),

    getMyTestResult: builder.query<StudentTestResult, string>({
      query: (testId) => `tests/${testId}/result`,
      providesTags: (_result, _error, testId) => [{ type: 'Test', id: `result-${testId}` }],
    }),

    getTestResults: builder.query<TestResultsResponse, string>({
      query: (testId) => `tests/${testId}/results`,
      providesTags: (_result, _error, testId) => [{ type: 'Test', id: `results-${testId}` }],
    }),

    getStudentTestResult: builder.query<
      StudentTestResult,
      { testId: string; studentId: string }
    >({
      query: ({ testId, studentId }) => `tests/${testId}/results/${studentId}`,
      providesTags: (_result, _error, { testId, studentId }) => [
        { type: 'Test', id: `result-${testId}-${studentId}` },
      ],
    }),

    getLessonTest: builder.query<StudentLessonTest, string>({
      query: (lessonId) => `lessons/${lessonId}/test`,
      transformResponse: (response: StudentLessonTest & Record<string, unknown>) =>
        normalizeStudentLessonTest(response),
      providesTags: (_result, _error, lessonId) => [
        { type: 'Test', id: `lesson-${lessonId}` },
        'Test',
      ],
    }),

    getMyTestAttempts: builder.query<TestAttemptList, AttemptsQuery | void>({
      query: (query) => ({
        url: 'me/test-attempts',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: ['Test'],
    }),

    getTestAttempts: builder.query<TestAttemptList, AttemptsQuery | void>({
      query: (query) => ({
        url: 'tests/attempts',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: ['Test'],
    }),

    getTestAttempt: builder.query<
      TestAttempt & { questions?: StudentLessonTest['questions'] },
      { testId: string; attemptId: string } | string
    >({
      query: (arg) => {
        const attemptId = typeof arg === 'string' ? arg : arg.attemptId;
        return `tests/attempts/${attemptId}`;
      },
      providesTags: (_result, _error, arg) => {
        const attemptId = typeof arg === 'string' ? arg : arg.attemptId;
        return [{ type: 'Test', id: `attempt-${attemptId}` }];
      },
    }),

    startTestAttempt: builder.mutation<
      TestAttempt & { questions?: StudentLessonTest['questions'] },
      string
    >({
      query: (testId) => ({
        url: `tests/${testId}/attempts`,
        method: 'POST',
      }),
      invalidatesTags: ['Test', 'Course'],
    }),

    saveAttemptAnswers: builder.mutation<
      TestAttempt,
      { testId?: string; attemptId: string; body: SaveAnswersRequest }
    >({
      query: ({ attemptId, body }) => ({
        url: `tests/attempts/${attemptId}/answers`,
        method: 'PATCH',
        body,
      }),
    }),

    submitTestAttempt: builder.mutation<
      TestAttempt,
      { testId?: string; attemptId: string; body: SubmitAttemptRequest }
    >({
      query: ({ attemptId, body }) => ({
        url: `tests/attempts/${attemptId}/submit`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Test', 'Course'],
    }),

    expireTestAttempt: builder.mutation<
      TestAttempt,
      { testId?: string; attemptId: string } | string
    >({
      query: (arg) => ({
        url: `tests/attempts/${typeof arg === 'string' ? arg : arg.attemptId}/expire`,
        method: 'POST',
      }),
      invalidatesTags: ['Test', 'Course'],
    }),
  }),
});

export const {
  useGetTestsQuery,
  useGetMyTeachingTestsQuery,
  useGetTestQuery,
  useCreateTestMutation,
  useUpdateTestMutation,
  useUpdateTestPublicationMutation,
  usePublishTestMutation,
  useUnpublishTestMutation,
  useArchiveTestMutation,
  useCreateQuestionMutation,
  useUpdateQuestionMutation,
  useDeleteQuestionMutation,
  useCreateOptionMutation,
  useUpdateOptionMutation,
  useDeleteOptionMutation,
  useGetCurrentTestsQuery,
  useGetTestContentQuery,
  useGetMyTestResultQuery,
  useGetTestResultsQuery,
  useGetStudentTestResultQuery,
  useGetLessonTestQuery,
  useLazyGetLessonTestQuery,
  useGetMyTestAttemptsQuery,
  useGetTestAttemptsQuery,
  useGetTestAttemptQuery,
  useStartTestAttemptMutation,
  useSaveAttemptAnswersMutation,
  useSubmitTestAttemptMutation,
  useExpireTestAttemptMutation,
} = testsApi;
