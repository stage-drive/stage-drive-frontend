import { baseApi } from '@/store/api/baseApi';
import type { TeacherDashboard } from '@/store/api/endpoints/dashboardApi';
import type { GroupStudentsResponse } from '@/store/api/endpoints/groupsApi';

export type CourseStatus = 'ACTIVE' | 'ARCHIVED';
export type CoursePublicationStatus = 'DRAFT' | 'PUBLISHED';

export interface CourseListItem {
  id: string;
  name: string;
  status: CourseStatus;
  publicationStatus: CoursePublicationStatus;
  description?: string | null;
}

export interface CourseListResponse {
  courses: CourseListItem[];
}

export interface CreateCourseRequest {
  name: string;
  description?: string | null;
}

export interface UpdateCourseRequest {
  name?: string;
  description?: string | null;
}

export interface UpdateCoursePublicationRequest {
  publicationStatus: CoursePublicationStatus;
}

export interface CourseChapter {
  id: string;
  title: string;
  description?: string | null;
  position: number;
  lessons: CourseLesson[];
}

export interface CourseLessonTestSummary {
  id: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  passed?: boolean;
  attemptsUsed?: number;
  attemptsLeft?: number | null;
  maxAttempts?: number | null;
  openAttemptId?: string | null;
  nextAttemptAvailable?: boolean;
  lockedNextUntilPassed?: boolean;
  /** Нормалізовано з nextAttemptAvailable. */
  canStart?: boolean;
  requiresLessonRetry?: boolean;
}

const normalizeLessonTestSummary = (
  test: CourseLessonTestSummary | null | undefined,
): CourseLessonTestSummary | null => {
  if (!test) return null;
  const nextAttemptAvailable =
    typeof test.nextAttemptAvailable === 'boolean'
      ? test.nextAttemptAvailable
      : Boolean(test.canStart);
  return {
    ...test,
    nextAttemptAvailable,
    canStart: nextAttemptAvailable,
    // Бек у progress не шле requiresLessonRetry; 0 спроб + не passed ≈ треба retry.
    requiresLessonRetry:
      Boolean(test.requiresLessonRetry) ||
      (test.passed === false &&
        test.attemptsLeft === 0 &&
        (test.maxAttempts == null || (test.attemptsUsed ?? 0) >= (test.maxAttempts ?? 3))),
  };
};

const normalizeCourseStructureTests = (course: CourseStructure): CourseStructure => ({
  ...course,
  chapters: (course.chapters ?? []).map((chapter) => ({
    ...chapter,
    lessons: (chapter.lessons ?? []).map((lesson) => ({
      ...lesson,
      test: normalizeLessonTestSummary(lesson.test),
    })),
  })),
});

export type CourseLessonPublicationStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type CourseLessonLifecycleStatus = 'ACTIVE' | 'ARCHIVED';

export interface CourseLesson {
  id: string;
  title: string;
  description?: string | null;
  position: number;
  publicationStatus?: CourseLessonPublicationStatus;
  status?: CourseLessonLifecycleStatus;
  materials?: CourseMaterial[];
  /** Present when backend embeds lesson test access for student content/progress. */
  test?: CourseLessonTestSummary | null;
}

export type CourseMaterialType = 'TEXT' | 'LINK' | 'VIDEO' | 'FILE';

export interface CourseMaterial {
  id: string;
  title: string;
  type: CourseMaterialType;
  body?: string | null;
  url?: string | null;
  position?: number;
}

export interface CourseStructure {
  id: string;
  name: string;
  description?: string | null;
  status: CourseStatus;
  publicationStatus: CoursePublicationStatus;
  chapters: CourseChapter[];
}

export interface CreateChapterRequest {
  title: string;
  description?: string | null;
  position?: number;
}

export interface UpdateChapterRequest {
  title?: string;
  description?: string | null;
  position?: number;
}

export interface CreateCourseLessonRequest {
  title: string;
  description?: string | null;
  position?: number;
}

export interface UpdateCourseLessonRequest {
  title?: string;
  description?: string | null;
  position?: number;
}

export interface CreateMaterialRequest {
  title: string;
  type?: CourseMaterialType;
  body?: string | null;
  position?: number;
}

export interface UpdateMaterialRequest {
  title?: string;
  type?: CourseMaterialType;
  body?: string | null;
  position?: number;
}

export interface CourseProgress {
  courseId: string;
  studentId?: string;
  completedLessonCount: number;
  totalLessonCount: number;
  percent: number;
  updatedAt?: string | null;
  lessons?: Array<{ lessonId: string; completed: boolean; completedAt?: string | null }>;
}

export interface CompleteLessonRequest {
  lessonId?: string;
}

export interface SaveTestResultRequest {
  score: number;
  passed: boolean;
}

export interface UpdateCourseLessonPublicationRequest {
  publicationStatus: CourseLessonPublicationStatus;
}

export interface CreateCourseLessonTestRequest {
  name: string;
  description?: string | null;
  passingScore: number;
  timeLimitMinutes?: number | null;
}

export interface CourseLessonTest {
  id: string;
  name: string;
  description?: string | null;
  lessonId: string;
  passingScore: number;
  maxAttempts: number;
  timeLimitMinutes?: number | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export const coursesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCourses: builder.query<CourseListResponse, void>({
      query: () => 'courses',
      providesTags: (result) =>
        result
          ? [
              ...result.courses.map(({ id }) => ({ type: 'Course' as const, id })),
              { type: 'Course', id: 'LIST' },
            ]
          : [{ type: 'Course', id: 'LIST' }],
    }),

    /**
     * TEACHER: GET /courses і GET /courses/{id} дають 403.
     * Беремо лише course ref з груп викладача (dashboard → groups/{id}/students).
     */
    getMyTeachingCourses: builder.query<CourseListResponse, void>({
      async queryFn(_arg, _api, _extraOptions, baseQuery) {
        const dashResult = await baseQuery('dashboard/teacher');
        if (dashResult.error) {
          return { error: dashResult.error };
        }

        const dash = dashResult.data as TeacherDashboard;
        const courses = new Map<string, CourseListItem>();

        for (const item of dash.groups) {
          const detail = await baseQuery(`groups/${item.id}/students`);
          const courseRef = detail.data
            ? (detail.data as GroupStudentsResponse).group.course
            : null;
          if (!courseRef || courses.has(courseRef.id)) continue;

          courses.set(courseRef.id, {
            id: courseRef.id,
            name: courseRef.name,
            status: 'ACTIVE',
            publicationStatus: 'PUBLISHED',
          });
        }

        return { data: { courses: Array.from(courses.values()) } };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.courses.map(({ id }) => ({ type: 'Course' as const, id })),
              { type: 'Course', id: 'LIST' },
            ]
          : [{ type: 'Course', id: 'LIST' }],
    }),

    getCourse: builder.query<CourseStructure, string>({
      query: (courseId) => `courses/${courseId}`,
      providesTags: (_result, _error, courseId) => [{ type: 'Course', id: courseId }],
    }),

    createCourse: builder.mutation<CourseListItem, CreateCourseRequest>({
      query: (body) => ({
        url: 'courses',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Course', id: 'LIST' }],
    }),

    updateCourse: builder.mutation<CourseListItem, { id: string; body: UpdateCourseRequest }>({
      query: ({ id, body }) => ({
        url: `courses/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Course', id },
        { type: 'Course', id: 'LIST' },
      ],
    }),

    deleteCourse: builder.mutation<void, string>({
      query: (id) => ({
        url: `courses/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Course', id: 'LIST' }],
    }),

    updateCoursePublication: builder.mutation<
      CourseListItem,
      { id: string; body: UpdateCoursePublicationRequest }
    >({
      query: ({ id, body }) => ({
        url: `courses/${id}/publication`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Course', id },
        { type: 'Course', id: 'LIST' },
      ],
    }),

    getCurrentCourse: builder.query<CourseListItem | CourseStructure, void>({
      query: () => 'courses/current',
      providesTags: ['Course'],
    }),

    getCourseContent: builder.query<CourseStructure, string>({
      query: (courseId) => `courses/${courseId}/content`,
      transformResponse: (response: CourseStructure) => normalizeCourseStructureTests(response),
      providesTags: (_result, _error, courseId) => [{ type: 'Course', id: courseId }],
    }),

    createChapter: builder.mutation<
      CourseChapter,
      { courseId: string; body: CreateChapterRequest }
    >({
      query: ({ courseId, body }) => ({
        url: `courses/${courseId}/chapters`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    updateChapter: builder.mutation<
      CourseChapter,
      { courseId: string; chapterId: string; body: UpdateChapterRequest }
    >({
      query: ({ courseId, chapterId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    deleteChapter: builder.mutation<void, { courseId: string; chapterId: string }>({
      query: ({ courseId, chapterId }) => ({
        url: `courses/${courseId}/chapters/${chapterId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    createCourseLesson: builder.mutation<
      CourseLesson,
      { courseId: string; chapterId: string; body: CreateCourseLessonRequest }
    >({
      query: ({ courseId, chapterId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    updateCourseLesson: builder.mutation<
      CourseLesson,
      { courseId: string; chapterId: string; lessonId: string; body: UpdateCourseLessonRequest }
    >({
      query: ({ courseId, chapterId, lessonId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    deleteCourseLesson: builder.mutation<
      void,
      { courseId: string; chapterId: string; lessonId: string }
    >({
      query: ({ courseId, chapterId, lessonId }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    updateCourseLessonPublication: builder.mutation<
      CourseLesson,
      {
        courseId: string;
        chapterId: string;
        lessonId: string;
        body: UpdateCourseLessonPublicationRequest;
      }
    >({
      query: ({ courseId, chapterId, lessonId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/publication`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    archiveCourseLesson: builder.mutation<
      CourseLesson,
      { courseId: string; chapterId: string; lessonId: string }
    >({
      query: ({ courseId, chapterId, lessonId }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/archive`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    createMaterial: builder.mutation<
      CourseMaterial,
      {
        courseId: string;
        chapterId: string;
        lessonId: string;
        body: CreateMaterialRequest;
      }
    >({
      query: ({ courseId, chapterId, lessonId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/materials`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    updateMaterial: builder.mutation<
      CourseMaterial,
      {
        courseId: string;
        chapterId: string;
        lessonId: string;
        materialId: string;
        body: UpdateMaterialRequest;
      }
    >({
      query: ({ courseId, chapterId, lessonId, materialId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/materials/${materialId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    uploadMaterial: builder.mutation<
      CourseMaterial,
      {
        courseId: string;
        chapterId: string;
        lessonId: string;
        body: FormData;
      }
    >({
      query: ({ courseId, chapterId, lessonId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/materials/upload`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    createCourseLessonTest: builder.mutation<
      CourseLessonTest,
      {
        courseId: string;
        chapterId: string;
        lessonId: string;
        body: CreateCourseLessonTestRequest;
      }
    >({
      query: ({ courseId, chapterId, lessonId, body }) => ({
        url: `courses/${courseId}/chapters/${chapterId}/lessons/${lessonId}/test`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [
        { type: 'Course', id: courseId },
        { type: 'Test', id: 'LIST' },
      ],
    }),

    getCurrentCourseProgress: builder.query<CourseProgress, void>({
      query: () => 'courses/current/progress',
      providesTags: ['Course'],
    }),

    getCourseProgress: builder.query<CourseProgress, string>({
      query: (courseId) => `courses/${courseId}/progress`,
      providesTags: (_result, _error, courseId) => [{ type: 'Course', id: courseId }],
    }),

    completeCourseLesson: builder.mutation<CourseProgress, { courseId: string; lessonId: string }>({
      query: ({ courseId, lessonId }) => ({
        url: `courses/${courseId}/lessons/${lessonId}/complete`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    saveCourseTestResult: builder.mutation<
      CourseProgress,
      { courseId: string; body: SaveTestResultRequest }
    >({
      query: ({ courseId, body }) => ({
        url: `courses/${courseId}/test`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),

    getStudentCourseProgress: builder.query<
      CourseProgress,
      { courseId: string; studentId: string }
    >({
      query: ({ courseId, studentId }) => `courses/${courseId}/students/${studentId}/progress`,
      providesTags: (_result, _error, { courseId }) => [{ type: 'Course', id: courseId }],
    }),
  }),
});

export const {
  useGetCoursesQuery,
  useGetMyTeachingCoursesQuery,
  useGetCourseQuery,
  useCreateCourseMutation,
  useUpdateCourseMutation,
  useDeleteCourseMutation,
  useUpdateCoursePublicationMutation,
  useGetCurrentCourseQuery,
  useGetCourseContentQuery,
  useCreateChapterMutation,
  useUpdateChapterMutation,
  useDeleteChapterMutation,
  useCreateCourseLessonMutation,
  useUpdateCourseLessonMutation,
  useDeleteCourseLessonMutation,
  useUpdateCourseLessonPublicationMutation,
  useArchiveCourseLessonMutation,
  useCreateMaterialMutation,
  useUpdateMaterialMutation,
  useUploadMaterialMutation,
  useCreateCourseLessonTestMutation,
  useGetCurrentCourseProgressQuery,
  useGetCourseProgressQuery,
  useCompleteCourseLessonMutation,
  useSaveCourseTestResultMutation,
  useGetStudentCourseProgressQuery,
} = coursesApi;
