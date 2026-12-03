import dayjs, { type Dayjs } from 'dayjs';

export const formatGroupPeriodLabel = (
  startDate?: string | null,
  endDate?: string | null,
): string | null => {
  if (!startDate && !endDate) return null;
  const start = startDate ? dayjs(startDate).format('DD.MM.YYYY') : '…';
  const end = endDate ? dayjs(endDate).format('DD.MM.YYYY') : '…';
  return `${start} – ${end}`;
};

/** Дата поза періодом навчання групи (порівняння по календарному дню). */
export const isOutsideGroupPeriod = (
  date: Dayjs,
  startDate?: string | null,
  endDate?: string | null,
): boolean => {
  if (startDate && date.isBefore(dayjs(startDate), 'day')) return true;
  if (endDate && date.isAfter(dayjs(endDate), 'day')) return true;
  return false;
};
