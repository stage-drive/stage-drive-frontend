import { baseApi } from '@/store/api/baseApi';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

export type NotificationType =
  | 'PRACTICE_BOOKED'
  | 'PRACTICE_CANCELLED'
  | 'PRACTICE_RESCHEDULED'
  | 'LESSON_CREATED'
  | 'LESSON_CANCELLED'
  | 'LESSON_RESCHEDULED'
  | 'LESSON_REMINDER'
  | 'TEST_COMPLETED'
  | 'PAYMENT_STATUS_CHANGED'
  | 'SYSTEM';

export type NotificationEntityType =
  | 'LESSON'
  | 'PRACTICE_LESSON'
  | 'TEST_ATTEMPT'
  | 'PAYMENT'
  | 'TEST'
  | string;

export type NotificationReadStatus = 'UNREAD' | 'READ';

export interface AppNotification {
  id: string;
  organizationId: string;
  userId: string;
  type: NotificationType | string;
  title: string;
  body: string;
  isRead: boolean;
  entityType?: NotificationEntityType | null;
  entityId?: string | null;
  meta?: Record<string, unknown> | null;
  createdAt: string;
}

export interface NotificationsQuery {
  status?: NotificationReadStatus;
  type?: NotificationType | string;
  page?: number;
  limit?: number;
}

export interface NotificationsListResponse {
  notifications: AppNotification[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UnreadCountResponse {
  count: number;
}

/**
 * На test-бекенді модуля notifications ще немає в swagger → будь-який GET дає 404 у консолі.
 * Увімкнути: VITE_NOTIFICATIONS_ENABLED=true після появи API.
 */
const NOTIFICATIONS_API_ENABLED = import.meta.env.VITE_NOTIFICATIONS_ENABLED === 'true';

/** null = ще не перевіряли; false = API немає / вимкнено; true = працює */
let notificationsAvailable: boolean | null = NOTIFICATIONS_API_ENABLED ? null : false;

const isNotFound = (error: FetchBaseQueryError | undefined) =>
  error?.status === 404;

const cleanParams = (query?: NotificationsQuery) =>
  Object.fromEntries(
    Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  );

const parseUnreadCount = (response: UnreadCountResponse | number) => {
  if (typeof response === 'number') return response;
  return response.count ?? 0;
};

const parseNotificationsList = (
  response: NotificationsListResponse | AppNotification[],
): NotificationsListResponse => {
  if (Array.isArray(response)) {
    return { notifications: response };
  }
  return {
    notifications: response.notifications ?? [],
    pagination: response.pagination,
  };
};

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<NotificationsListResponse, NotificationsQuery | void>({
      async queryFn(query, _api, _extraOptions, baseQuery) {
        if (notificationsAvailable === false) {
          return { data: { notifications: [] } };
        }

        const result = await baseQuery({
          url: 'notifications',
          params: cleanParams(query ?? undefined),
        });

        if (result.error) {
          if (isNotFound(result.error)) {
            notificationsAvailable = false;
            return { data: { notifications: [] } };
          }
          return { error: result.error };
        }

        notificationsAvailable = true;
        return {
          data: parseNotificationsList(
            result.data as NotificationsListResponse | AppNotification[],
          ),
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.notifications.map(({ id }) => ({ type: 'Notification' as const, id })),
              { type: 'Notification', id: 'LIST' },
            ]
          : [{ type: 'Notification', id: 'LIST' }],
    }),

    getUnreadNotificationsCount: builder.query<number, void>({
      async queryFn(_arg, _api, _extraOptions, baseQuery) {
        if (notificationsAvailable === false) {
          return { data: 0 };
        }

        const result = await baseQuery('notifications/unread-count');
        if (result.error) {
          if (isNotFound(result.error)) {
            notificationsAvailable = false;
            return { data: 0 };
          }
          return { error: result.error };
        }

        notificationsAvailable = true;
        return { data: parseUnreadCount(result.data as UnreadCountResponse | number) };
      },
      providesTags: [{ type: 'Notification', id: 'UNREAD_COUNT' }],
    }),

    getNotification: builder.query<AppNotification, string>({
      async queryFn(id, _api, _extraOptions, baseQuery) {
        if (notificationsAvailable === false) {
          return {
            error: { status: 404, data: { message: 'Notifications API disabled' } },
          };
        }
        const result = await baseQuery(`notifications/${id}`);
        if (result.error) return { error: result.error };
        return { data: result.data as AppNotification };
      },
      providesTags: (_result, _error, id) => [{ type: 'Notification', id }],
    }),

    markNotificationRead: builder.mutation<AppNotification, string>({
      async queryFn(id, _api, _extraOptions, baseQuery) {
        if (notificationsAvailable === false) {
          return {
            error: { status: 404, data: { message: 'Notifications API disabled' } },
          };
        }
        const result = await baseQuery({
          url: `notifications/${id}/read`,
          method: 'PATCH',
        });
        if (result.error) return { error: result.error };
        return { data: result.data as AppNotification };
      },
      invalidatesTags: (_result, _error, id) => [
        { type: 'Notification', id },
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),

    markAllNotificationsRead: builder.mutation<{ updated: number } | void, void>({
      async queryFn(_arg, _api, _extraOptions, baseQuery) {
        if (notificationsAvailable === false) {
          return { data: { updated: 0 } };
        }
        const result = await baseQuery({
          url: 'notifications/read-all',
          method: 'POST',
        });
        if (result.error) return { error: result.error };
        return { data: result.data as { updated: number } | void };
      },
      invalidatesTags: [
        { type: 'Notification', id: 'LIST' },
        { type: 'Notification', id: 'UNREAD_COUNT' },
      ],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetUnreadNotificationsCountQuery,
  useGetNotificationQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
