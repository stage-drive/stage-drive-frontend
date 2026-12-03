import { baseApi } from '@/store/api/baseApi';

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export type TimeOffType = 'VACATION' | 'SICK_LEAVE' | 'DAY_OFF' | 'OTHER';

export interface WorkingHoursInterval {
  dayOfWeek: DayOfWeek;
  start: string;
  end: string;
}

export interface WorkingHours {
  instructorId: string;
  timezone: string;
  intervals: WorkingHoursInterval[];
}

export interface ReplaceWorkingHoursRequest {
  intervals: WorkingHoursInterval[];
}

export interface TimeOffItem {
  id: string;
  instructorId: string;
  type: TimeOffType;
  reason: string | null;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimeOffList {
  items?: TimeOffItem[];
  timeOff?: TimeOffItem[];
}

export interface CreateTimeOffRequest {
  type?: TimeOffType;
  startDate?: string;
  endDate?: string;
  startsAt?: string;
  endsAt?: string;
  reason?: string;
}

export const instructorsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWorkingHours: builder.query<WorkingHours, string>({
      query: (instructorId) => `instructors/${instructorId}/working-hours`,
      providesTags: (_result, _error, instructorId) => [
        { type: 'Instructor', id: instructorId },
        'Schedule',
      ],
    }),

    replaceWorkingHours: builder.mutation<
      WorkingHours,
      { instructorId: string; body: ReplaceWorkingHoursRequest }
    >({
      query: ({ instructorId, body }) => ({
        url: `instructors/${instructorId}/working-hours`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { instructorId }) => [
        { type: 'Instructor', id: instructorId },
        'Schedule',
      ],
    }),

    getTimeOff: builder.query<TimeOffItem[], string>({
      query: (instructorId) => `instructors/${instructorId}/time-off`,
      transformResponse: (response: TimeOffList | TimeOffItem[]) => {
        if (Array.isArray(response)) return response;
        return response.items ?? response.timeOff ?? [];
      },
      providesTags: (_result, _error, instructorId) => [
        { type: 'Instructor', id: instructorId },
        'Schedule',
      ],
    }),

    createTimeOff: builder.mutation<
      TimeOffItem,
      { instructorId: string; body: CreateTimeOffRequest }
    >({
      query: ({ instructorId, body }) => ({
        url: `instructors/${instructorId}/time-off`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { instructorId }) => [
        { type: 'Instructor', id: instructorId },
        'Schedule',
      ],
    }),

    deleteTimeOff: builder.mutation<void, { instructorId: string; timeOffId: string }>({
      query: ({ instructorId, timeOffId }) => ({
        url: `instructors/${instructorId}/time-off/${timeOffId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { instructorId }) => [
        { type: 'Instructor', id: instructorId },
        'Schedule',
      ],
    }),
  }),
});

export const {
  useGetWorkingHoursQuery,
  useReplaceWorkingHoursMutation,
  useGetTimeOffQuery,
  useCreateTimeOffMutation,
  useDeleteTimeOffMutation,
} = instructorsApi;
