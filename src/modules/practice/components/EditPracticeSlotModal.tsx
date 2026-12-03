import { useEffect } from 'react';
import { Form, Input, InputNumber, Modal, Select } from 'antd';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import { useGetCarsQuery } from '@/store/api/endpoints/carsApi';
import type { PracticeLesson, UpdatePracticeLessonRequest } from '@/store/api/endpoints/lessonsApi';
import { useGetOrganizationMembersQuery } from '@/store/api/endpoints/usersApi';

interface EditPracticeSlotFormValues {
  instructorId: string;
  carId: string;
  durationMin: number;
  meetingPlace: string;
}

interface EditPracticeSlotModalProps {
  lesson: PracticeLesson | null;
  isSending: boolean;
  onClose: () => void;
  onSubmit: (body: UpdatePracticeLessonRequest) => void;
}

export const EditPracticeSlotModal = ({
  lesson,
  isSending,
  onClose,
  onSubmit,
}: EditPracticeSlotModalProps) => {
  const [form] = Form.useForm<EditPracticeSlotFormValues>();
  const instructorId = Form.useWatch('instructorId', form);
  const open = Boolean(lesson);

  const { data: instructorsData, isLoading: instructorsLoading } = useGetOrganizationMembersQuery(
    { role: 'INSTRUCTOR', status: 'ACTIVE', limit: 100 },
    { skip: !open },
  );
  const { data: carsData, isLoading: carsLoading } = useGetCarsQuery(
    { instructorId, status: 'AVAILABLE', limit: 100 },
    { skip: !open || !instructorId },
  );

  useEffect(() => {
    if (!lesson) return;
    form.setFieldsValue({
      instructorId: lesson.instructor.id,
      carId: lesson.car?.id,
      durationMin: lesson.durationMin,
      meetingPlace: lesson.meetingPlace ?? '',
    });
  }, [form, lesson]);

  const carOptions = (carsData?.cars ?? []).map((car) => ({
    value: car.id,
    label: `${car.plateNumber} · ${car.category} · ${TRANSMISSION_LABELS[car.transmission]}`,
  }));
  if (lesson?.car && !carOptions.some((option) => option.value === lesson.car?.id)) {
    carOptions.unshift({
      value: lesson.car.id,
      label: `${lesson.car.plateNumber} · ${lesson.car.category} · ${TRANSMISSION_LABELS[lesson.car.transmission]}`,
    });
  }

  return (
    <Modal
      centered
      title="Редагувати заняття"
      open={open}
      okText="Зберегти"
      cancelText="Скасувати"
      confirmLoading={isSending}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() =>
        void form.validateFields().then((values) =>
          onSubmit({
            instructorId: values.instructorId,
            carId: values.carId,
            durationMin: values.durationMin,
            meetingPlace: values.meetingPlace.trim(),
          }),
        )
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="Інструктор"
          name="instructorId"
          rules={[{ required: true, message: 'Оберіть інструктора' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            loading={instructorsLoading}
            options={(instructorsData?.users ?? []).map((user) => ({
              value: user.id,
              label: `${user.lastName} ${user.firstName}`,
            }))}
            onChange={() => form.setFieldValue('carId', undefined)}
          />
        </Form.Item>
        <Form.Item
          label="Автомобіль"
          name="carId"
          rules={[{ required: true, message: 'Оберіть автомобіль' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            loading={carsLoading}
            options={carOptions}
            placeholder="Автомобіль інструктора"
          />
        </Form.Item>
        <Form.Item
          label="Тривалість, хв"
          name="durationMin"
          rules={[
            { required: true, message: 'Вкажіть тривалість' },
            { type: 'number', min: 60, max: 240, message: 'Від 60 до 240 хвилин' },
          ]}
        >
          <InputNumber min={60} max={240} step={60} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          label="Місце зустрічі"
          name="meetingPlace"
          rules={[
            { required: true, message: 'Вкажіть місце зустрічі' },
            { max: 255, message: 'Максимум 255 символів' },
          ]}
        >
          <Input />
        </Form.Item>
      </Form>
    </Modal>
  );
};
