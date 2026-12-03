import { baseApi } from '@/store/api/baseApi';
import type { TeacherDashboard } from '@/store/api/endpoints/dashboardApi';
import type { TrainingStatus } from '@/store/api/endpoints/studentsApi';

export type TrainingGroupStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export interface GroupTeacher {
  id: string;
  firstName: string;
  lastName: string;
}

export interface GroupCourse {
  id: string;
  name: string;
}

export interface TrainingGroupListItem {
  id: string;
  name: string;
  status: TrainingGroupStatus;
  startDate: string | null;
  endDate: string | null;
  teacher: GroupTeacher;
  course?: GroupCourse | null;
  studentsCount: number;
  createdAt: string;
}

export interface TrainingGroupListResponse {
  groups: TrainingGroupListItem[];
}

export interface GroupStudent {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  trainingStatus: TrainingStatus | null;
  enrolledAt: string;
}

export interface GroupStudentsResponse {
  group: TrainingGroupListItem;
  students: GroupStudent[];
}

export interface CreateGroupRequest {
  name: string;
  teacherId: string;
  startDate?: string;
  endDate?: string;
}

export interface UpdateGroupRequest {
  name?: string;
  teacherId?: string;
  startDate?: string | null;
  endDate?: string | null;
}

export interface UpdateGroupStatusRequest {
  status: TrainingGroupStatus;
}

export interface AssignGroupCourseRequest {
  courseId: string | null;
}

export interface AddGroupStudentRequest {
  studentId: string;
}

export const groupsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getGroups: builder.query<TrainingGroupListResponse, void>({
      query: () => 'groups',
      providesTags: (result) =>
        result
          ? [
              ...result.groups.map(({ id }) => ({ type: 'Group' as const, id })),
              { type: 'Group', id: 'LIST' },
            ]
          : [{ type: 'Group', id: 'LIST' }],
    }),

    /** TEACHER: GET /groups дає 403 — беремо групи з dashboard і збагачуємо period/course з картки. */
    getMyTeachingGroups: builder.query<TrainingGroupListResponse, void>({
      async queryFn(_arg, _api, _extraOptions, baseQuery) {
        const dashResult = await baseQuery('dashboard/teacher');
        if (dashResult.error) {
          return { error: dashResult.error };
        }

        const dash = dashResult.data as TeacherDashboard;
        const groups: TrainingGroupListItem[] = [];

        for (const item of dash.groups) {
          const detail = await baseQuery(`groups/${item.id}/students`);
          if (detail.data) {
            groups.push((detail.data as GroupStudentsResponse).group);
            continue;
          }

          groups.push({
            id: item.id,
            name: item.name,
            status: item.status,
            startDate: null,
            endDate: null,
            teacher: {
              id: dash.teacher.id,
              firstName: dash.teacher.firstName,
              lastName: dash.teacher.lastName,
            },
            course: null,
            studentsCount: item.studentsCount,
            createdAt: '',
          });
        }

        return { data: { groups } };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.groups.map(({ id }) => ({ type: 'Group' as const, id })),
              { type: 'Group', id: 'LIST' },
            ]
          : [{ type: 'Group', id: 'LIST' }],
    }),

    getGroupStudents: builder.query<GroupStudentsResponse, string>({
      query: (id) => `groups/${id}/students`,
      providesTags: (_result, _error, id) => [
        { type: 'Group', id },
        'Student',
      ],
    }),

    createGroup: builder.mutation<TrainingGroupListItem, CreateGroupRequest>({
      query: (body) => ({
        url: 'groups',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Group', id: 'LIST' }, 'Dashboard'],
    }),

    updateGroup: builder.mutation<
      TrainingGroupListItem,
      { id: string; body: UpdateGroupRequest }
    >({
      query: ({ id, body }) => ({
        url: `groups/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Group', id },
        { type: 'Group', id: 'LIST' },
        'Dashboard',
      ],
    }),

    updateGroupStatus: builder.mutation<
      TrainingGroupListItem,
      { id: string; body: UpdateGroupStatusRequest }
    >({
      query: ({ id, body }) => ({
        url: `groups/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Group', id },
        { type: 'Group', id: 'LIST' },
        'Dashboard',
      ],
    }),

    assignGroupCourse: builder.mutation<
      TrainingGroupListItem,
      { id: string; body: AssignGroupCourseRequest }
    >({
      query: ({ id, body }) => ({
        url: `groups/${id}/course`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Group', id },
        { type: 'Group', id: 'LIST' },
      ],
    }),

    addGroupStudent: builder.mutation<
      GroupStudentsResponse,
      { id: string; body: AddGroupStudentRequest }
    >({
      query: ({ id, body }) => ({
        url: `groups/${id}/students`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Group', id },
        { type: 'Group', id: 'LIST' },
        'Student',
      ],
    }),

    removeGroupStudent: builder.mutation<void, { id: string; studentId: string }>({
      query: ({ id, studentId }) => ({
        url: `groups/${id}/students/${studentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Group', id },
        { type: 'Group', id: 'LIST' },
        'Student',
      ],
    }),
  }),
});

export const {
  useGetGroupsQuery,
  useGetMyTeachingGroupsQuery,
  useGetGroupStudentsQuery,
  useCreateGroupMutation,
  useUpdateGroupMutation,
  useUpdateGroupStatusMutation,
  useAssignGroupCourseMutation,
  useAddGroupStudentMutation,
  useRemoveGroupStudentMutation,
} = groupsApi;
