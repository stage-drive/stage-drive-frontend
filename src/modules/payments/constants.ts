import type { StudentPaymentStatus } from '@/store/api/endpoints/studentsApi';
import { STATUS_COLOR } from '@/shared/constants/statusTags';

export const PAYMENT_STATUS_LABELS: Record<StudentPaymentStatus, string> = {
  PAID: 'Оплачено',
  NOT_PAID: 'Не оплачено',
};

export const PAYMENT_STATUS_COLORS: Record<StudentPaymentStatus, string> = {
  PAID: STATUS_COLOR.success,
  NOT_PAID: STATUS_COLOR.warning,
};
