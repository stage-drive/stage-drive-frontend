import { baseApi } from '@/store/api/baseApi';

export type NotificationType =
  | 'SCHEDULE_CREATED'
  | 'SCHEDULE_RESCHEDULED'
  | 'SCHEDULE_CANCELLED'
  | 'PRACTICE_BOOKED'
  | 'PRACTICE_ASSIGNED'
  | 'PRACTICE_CONFIRMED'
  | 'PRACTICE_REJECTED'
  | 'PRACTICE_CANCELLED'
  | 'PRACTICE_RESCHEDULED'
  | 'PRACTICE_COMPLETED'
  | 'PRACTICE_NO_SHOW'
  | 'TEST_PUBLISHED'
  | 'TEST_PASSED'
  | 'TEST_FAILED'
  | 'PAYMENT_RECORDED'
  | 'PAYMENT_STATUS_CHANGED';

export type NotificationEntityType =
  | 'THEORY_LESSON'
  | 'PRACTICE_LESSON'
  | 'TEST'
  | 'TEST_ATTEMPT'
  | 'PAYMENT';

export type NotificationReadStatus = 'UNREAD' | 'READ';

export interface NotificationEntity {
  type: NotificationEntityType;
  id: string;
}

export interface AppNotification {
  id: string;
  type: NotificationType | string;
  text: string;
  readStatus: NotificationReadStatus;
  createdAt: string;
  readAt: string | null;
  entity: NotificationEntity | null;
}

export interface NotificationsQuery {
  readStatus?: NotificationReadStatus;
  page?: number;
  limit?: number;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NotificationsListResponse {
  items: AppNotification[];
  pagination: NotificationPagination;
  unreadCount: number;
}

export interface UnreadCountResponse {
  count: number;
}

export interface NotificationStatus extends AppNotification {
  unreadCount: number;
}

export interface MarkAllNotificationsReadResponse {
  updated: number;
  unreadCount: number;
}

export interface DeleteNotificationsResponse {
  deleted: number;
  unreadCount: number;
}

const cleanParams = (query?: NotificationsQuery) =>
  Object.fromEntries(
    Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  );

const listTags = (result?: NotificationsListResponse) =>
  result
    ? [
        ...result.items.map(({ id }) => ({ type: 'Notification' as const, id })),
        { type: 'Notification' as const, id: 'LIST' },
        { type: 'Notification' as const, id: 'UNREAD_COUNT' },
      ]
    : [
        { type: 'Notification' as const, id: 'LIST' },
        { type: 'Notification' as const, id: 'UNREAD_COUNT' },
      ];

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<NotificationsListResponse, NotificationsQuery | void>({
      query: (query) => ({
        url: 'notifications',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: (result) => listTags(result),
    }),

    getUnreadNotificationsCount: builder.query<UnreadCountResponse, void>({
      query: () => 'notifications/unread-count',
      providesTags: [{ type: 'Notification', id: 'UNREAD_COUNT' }],
    }),

    markNotificationRead: builder.mutation<NotificationStatus, string>({
      query: (id) => ({
        url: `notifications/${id}/read`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Notification', id },
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),

    markNotificationUnread: builder.mutation<NotificationStatus, string>({
      query: (id) => ({
        url: `notifications/${id}/unread`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Notification', id },
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),

    markAllNotificationsRead: builder.mutation<MarkAllNotificationsReadResponse, void>({
      query: () => ({
        url: 'notifications/read-all',
        method: 'PATCH',
      }),
      invalidatesTags: [
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),

    deleteNotifications: builder.mutation<DeleteNotificationsResponse, string[]>({
      query: (ids) => ({
        url: 'notifications/delete',
        method: 'POST',
        body: { ids },
      }),
      invalidatesTags: [
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),

    clearAllNotifications: builder.mutation<DeleteNotificationsResponse, void>({
      query: () => ({
        url: 'notifications/clear',
        method: 'DELETE',
      }),
      invalidatesTags: [
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),

    deleteNotification: builder.mutation<DeleteNotificationsResponse, string>({
      query: (id) => ({
        url: `notifications/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Notification', id },
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),

    getNotificationTarget: builder.query<NotificationEntity, string>({
      query: (id) => `notifications/${id}/target`,
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetUnreadNotificationsCountQuery,
  useMarkNotificationReadMutation,
  useMarkNotificationUnreadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationsMutation,
  useClearAllNotificationsMutation,
  useDeleteNotificationMutation,
  useLazyGetNotificationTargetQuery,
} = notificationsApi;
