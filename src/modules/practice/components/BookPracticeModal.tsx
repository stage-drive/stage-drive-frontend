import { Descriptions, Modal } from 'antd';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import {
  formatDuration,
  formatPracticeClock,
  formatPracticeDate,
  personName,
} from '@/modules/practice/utils/practiceRules';
import type { AvailablePracticeSlot } from '@/store/api/endpoints/lessonsApi';

interface BookPracticeModalProps {
  slot: AvailablePracticeSlot | null;
  timezone: string;
  isSending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const BookPracticeModal = ({
  slot,
  timezone,
  isSending,
  onClose,
  onConfirm,
}: BookPracticeModalProps) => (
  <Modal
    centered
    title="Підтвердження запису"
    open={Boolean(slot)}
    okText="Записатися"
    cancelText="Назад"
    confirmLoading={isSending}
    onCancel={onClose}
    onOk={onConfirm}
    destroyOnHidden
  >
    {slot ? (
      <Descriptions column={1} bordered size="small">
        <Descriptions.Item label="Дата">{formatPracticeDate(slot.scheduledAt, timezone)}</Descriptions.Item>
        <Descriptions.Item label="Час">
          {formatPracticeClock(slot.scheduledAt, timezone)}–{formatPracticeClock(slot.endsAt, timezone)}
        </Descriptions.Item>
        <Descriptions.Item label="Тривалість">{formatDuration(slot.durationMin)}</Descriptions.Item>
        <Descriptions.Item label="Інструктор">{personName(slot.instructor)}</Descriptions.Item>
        <Descriptions.Item label="Автомобіль">{slot.car.plateNumber}</Descriptions.Item>
        <Descriptions.Item label="Категорія">{slot.car.category}</Descriptions.Item>
        <Descriptions.Item label="Коробка передач">
          {TRANSMISSION_LABELS[slot.car.transmission]}
        </Descriptions.Item>
        <Descriptions.Item label="Місце зустрічі">{slot.meetingPlace?.trim() || '—'}</Descriptions.Item>
      </Descriptions>
    ) : null}
  </Modal>
);
