import { baseApi } from '@/store/api/baseApi';
import type { StudentCategory, StudentTransmission } from '@/store/api/endpoints/studentsApi';
import type { UserRole } from '@/store/api/types';

export type OrganizationMemberStatus = 'INVITED' | 'ACTIVE' | 'BLOCKED' | 'ARCHIVED';
export type MemberManageStatus = 'ACTIVE' | 'BLOCKED' | 'ARCHIVED';
export type MemberAssignableRole = Exclude<UserRole, 'OWNER'>;

export interface MemberCar {
  id: string;
  plateNumber: string;
  category: StudentCategory;
  transmission: StudentTransmission;
  status: 'AVAILABLE' | 'MAINTENANCE' | 'INACTIVE';
}

export interface OrganizationMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  status: OrganizationMemberStatus;
  organizationId: string;
  cars: MemberCar[];
  invitation?: {
    id: string;
    status: 'PENDING' | 'ACCEPTED' | 'CANCELLED' | 'EXPIRED';
    expiresAt?: string;
  } | null;
}

export interface OrganizationMembersQuery {
  search?: string;
  role?: UserRole;
  status?: OrganizationMemberStatus;
  sortBy?: 'firstName' | 'lastName' | 'email' | 'phone' | 'role' | 'status' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface OrganizationMembersResponse {
  users: OrganizationMember[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UpdateOrganizationMemberRequest {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
}

export interface UpdateOrganizationMemberStatusRequest {
  status: MemberManageStatus;
}

export interface UpdateOrganizationMemberRoleRequest {
  role: MemberAssignableRole;
}

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getOrganizationMembers: builder.query<OrganizationMembersResponse, OrganizationMembersQuery>({
      query: (query) => ({
        url: 'users',
        params: Object.fromEntries(
          Object.entries(query).filter(([, value]) => value !== undefined && value !== ''),
        ),
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.users.map(({ id }) => ({ type: 'User' as const, id })),
              { type: 'User', id: 'LIST' },
            ]
          : [{ type: 'User', id: 'LIST' }],
    }),

    getOrganizationMember: builder.query<OrganizationMember, string>({
      query: (id) => `users/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'User', id }],
    }),

    updateOrganizationMember: builder.mutation<
      OrganizationMember,
      { id: string; body: UpdateOrganizationMemberRequest }
    >({
      query: ({ id, body }) => ({
        url: `users/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),

    updateOrganizationMemberStatus: builder.mutation<
      OrganizationMember,
      { id: string; body: UpdateOrganizationMemberStatusRequest }
    >({
      query: ({ id, body }) => ({
        url: `users/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
        'Dashboard',
      ],
    }),

    updateOrganizationMemberRole: builder.mutation<
      OrganizationMember,
      { id: string; body: UpdateOrganizationMemberRoleRequest }
    >({
      query: ({ id, body }) => ({
        url: `users/${id}/role`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
        'Dashboard',
      ],
    }),
  }),
});

export const {
  useGetOrganizationMembersQuery,
  useGetOrganizationMemberQuery,
  useUpdateOrganizationMemberMutation,
  useUpdateOrganizationMemberStatusMutation,
  useUpdateOrganizationMemberRoleMutation,
} = usersApi;
