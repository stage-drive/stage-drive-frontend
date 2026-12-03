import { baseApi } from '@/store/api/baseApi';

export type PaymentStatus = 'NOT_PAID' | 'PAID';

export interface PaymentStudent {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  group?: { id: string; name: string } | null;
}

export interface CurrentPayment {
  id: string;
  amount: string;
  currency: string;
  status: PaymentStatus;
  paidAt: string | null;
  purpose: string;
  comment?: string | null;
}

export interface PaymentOverviewItem {
  student: PaymentStudent;
  status: PaymentStatus;
  currentPayment: CurrentPayment | null;
}

export interface PaymentPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaymentOverviewList {
  students: PaymentOverviewItem[];
  pagination: PaymentPagination;
}

export interface PaymentRecord extends CurrentPayment {
  organizationId: string;
  studentId: string;
  student?: PaymentStudent | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentRecordList {
  payments: PaymentRecord[];
  pagination: PaymentPagination;
}

export interface PaymentHistoryItem {
  id: string;
  paymentId: string;
  action: string;
  createdAt: string;
  comment?: string | null;
  changedBy?: { id: string; firstName: string; lastName: string } | null;
}

export interface PaymentHistoryList {
  history: PaymentHistoryItem[];
  pagination: PaymentPagination;
}

export interface StudentPaymentSummary {
  status: PaymentStatus;
  currentPayment: PaymentRecord | null;
  totalsPaid: Array<{ currency: string; amount: string }>;
  payments: PaymentRecord[];
}

export interface CreatePaymentRequest {
  studentId: string;
  amount: number;
  purpose: string;
  currency?: string;
  status?: PaymentStatus;
  paidAt?: string;
  comment?: string;
}

export interface UpdatePaymentRequest {
  amount?: number;
  currency?: string;
  paidAt?: string;
  purpose?: string;
  comment?: string | null;
}

export interface UpdatePaymentStatusRequest {
  status: PaymentStatus;
  paidAt?: string;
  comment?: string;
}

export interface PaymentsQuery {
  search?: string;
  status?: PaymentStatus;
  page?: number;
  limit?: number;
}

const cleanParams = (query?: PaymentsQuery) =>
  Object.fromEntries(
    Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  );

export const paymentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPaymentsOverview: builder.query<PaymentOverviewList, PaymentsQuery | void>({
      query: (query) => ({
        url: 'payments',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: ['Payment'],
    }),

    createPayment: builder.mutation<PaymentRecord, CreatePaymentRequest>({
      query: (body) => ({
        url: 'payments',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Payment', 'Student'],
    }),

    getPaymentRecords: builder.query<PaymentRecordList, PaymentsQuery | void>({
      query: (query) => ({
        url: 'payments/records',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: ['Payment'],
    }),

    getPaymentHistory: builder.query<PaymentHistoryList, PaymentsQuery | void>({
      query: (query) => ({
        url: 'payments/history',
        params: cleanParams(query ?? undefined),
      }),
      providesTags: ['Payment'],
    }),

    getPayment: builder.query<PaymentRecord, string>({
      query: (id) => `payments/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Payment', id }],
    }),

    updatePayment: builder.mutation<PaymentRecord, { id: string; body: UpdatePaymentRequest }>({
      query: ({ id, body }) => ({
        url: `payments/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Payment', id }, 'Payment'],
    }),

    updatePaymentStatus: builder.mutation<
      PaymentRecord,
      { id: string; body: UpdatePaymentStatusRequest }
    >({
      query: ({ id, body }) => ({
        url: `payments/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Payment', id }, 'Payment'],
    }),

    getStudentPayments: builder.query<StudentPaymentSummary, string>({
      query: (studentId) => `students/${studentId}/payments`,
      providesTags: ['Payment'],
    }),

    getMyPayments: builder.query<StudentPaymentSummary, void>({
      query: () => 'me/payments',
      providesTags: ['Payment'],
    }),
  }),
});

export const {
  useGetPaymentsOverviewQuery,
  useCreatePaymentMutation,
  useGetPaymentRecordsQuery,
  useGetPaymentHistoryQuery,
  useGetPaymentQuery,
  useUpdatePaymentMutation,
  useUpdatePaymentStatusMutation,
  useGetStudentPaymentsQuery,
  useGetMyPaymentsQuery,
} = paymentsApi;
