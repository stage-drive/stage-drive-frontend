import { useMemo } from 'react';
import { Alert, DatePicker, Form, Input, InputNumber, Modal, Select, TimePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import { toSchoolDateTimeIso } from '@/modules/schedule/utils/lessonTime';
import { TRANSMISSION_LABELS } from '@/modules/students/constants';
import { useGetCarsQuery } from '@/store/api/endpoints/carsApi';
import type { CreatePracticeSlotRequest } from '@/store/api/endpoints/lessonsApi';
import { useGetStudentsQuery } from '@/store/api/endpoints/studentsApi';
import { useGetOrganizationMembersQuery } from '@/store/api/endpoints/usersApi';

interface CreatePracticeSlotFormValues {
  studentId: string;
  instructorId?: string;
  carId?: string;
  date: Dayjs;
  time: Dayjs;
  durationMin: number;
  meetingPlace: string;
}

interface CreatePracticeSlotModalProps {
  open: boolean;
  isSending: boolean;
  timezone: string;
  onClose: () => void;
  onSubmit: (body: CreatePracticeSlotRequest) => void;
}

export const CreatePracticeSlotModal = ({
  open,
  isSending,
  timezone,
  onClose,
  onSubmit,
}: CreatePracticeSlotModalProps) => {
  const [form] = Form.useForm<CreatePracticeSlotFormValues>();
  const studentId = Form.useWatch('studentId', form);
  const instructorId = Form.useWatch('instructorId', form);

  const { data: studentsData, isLoading: studentsLoading } = useGetStudentsQuery(
    { trainingStatus: 'PRACTICE', status: 'ACTIVE', limit: 100, sortBy: 'lastName' },
    { skip: !open },
  );
  const { data: instructorsData, isLoading: instructorsLoading } = useGetOrganizationMembersQuery(
    { role: 'INSTRUCTOR', status: 'ACTIVE', limit: 100 },
    { skip: !open },
  );
  const { data: carsData, isLoading: carsLoading } = useGetCarsQuery(
    { instructorId, status: 'AVAILABLE', limit: 100 },
    { skip: !open || !instructorId },
  );

  const students = useMemo(() => studentsData?.students ?? [], [studentsData]);
  const selectedStudent = students.find((student) => student.id === studentId);

  return (
    <Modal
      centered
      title="Призначити заняття вручну"
      open={open}
      okText="Створити"
      cancelText="Скасувати"
      confirmLoading={isSending}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() =>
        void form.validateFields().then((values) => {
          const body: CreatePracticeSlotRequest = {
            studentId: values.studentId,
            scheduledAt: toSchoolDateTimeIso(
              values.date.format('YYYY-MM-DD'),
              values.time.format('HH:mm'),
              timezone,
            ),
            durationMin: values.durationMin,
            meetingPlace: values.meetingPlace.trim(),
          };
          if (values.instructorId) body.instructorId = values.instructorId;
          if (values.carId) body.carId = values.carId;
          onSubmit(body);
        })
      }
      destroyOnHidden
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title="Разове заняття поза графіком"
        description="Зазвичай студент записується сам на час із графіка інструктора, а інструктор підтверджує. Тут можна призначити одне заняття вручну, якщо потрібно терміново."
      />
      <Form form={form} layout="vertical" initialValues={{ durationMin: 120 }}>
        <Form.Item
          label="Студент"
          name="studentId"
          rules={[{ required: true, message: 'Оберіть студента' }]}
          extra={
            selectedStudent?.instructor
              ? `Інструктор за замовчуванням: ${selectedStudent.instructor.lastName} ${selectedStudent.instructor.firstName}`
              : 'Потрібен статус PRACTICE, оплата PAID і закріплений інструктор/авто.'
          }
        >
          <Select
            showSearch
            optionFilterProp="label"
            loading={studentsLoading}
            placeholder="Студент зі статусом PRACTICE"
            options={students.map((student) => ({
              value: student.id,
              label: `${student.lastName} ${student.firstName}${
                student.paymentStatus === 'PAID' ? '' : ' · не PAID'
              }`,
            }))}
            onChange={() => form.setFieldsValue({ instructorId: undefined, carId: undefined })}
            notFoundContent="Немає студентів зі статусом PRACTICE"
          />
        </Form.Item>
        <Form.Item
          label="Інструктор (опційно)"
          name="instructorId"
          extra="Порожньо = інструктор студента."
        >
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            loading={instructorsLoading}
            placeholder="За замовчуванням — з картки студента"
            options={(instructorsData?.users ?? []).map((user) => ({
              value: user.id,
              label: `${user.lastName} ${user.firstName}`,
            }))}
            onChange={() => form.setFieldValue('carId', undefined)}
          />
        </Form.Item>
        <Form.Item
          label="Автомобіль (опційно)"
          name="carId"
          extra="Порожньо = авто студента. Якщо обрали інструктора — його AVAILABLE авто."
        >
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            disabled={!instructorId}
            loading={carsLoading}
            placeholder={
              instructorId
                ? 'Автомобіль цього інструктора'
                : 'Спочатку оберіть інструктора або лишіть порожнім'
            }
            options={(carsData?.cars ?? []).map((car) => ({
              value: car.id,
              label: `${car.plateNumber} · ${car.category} · ${TRANSMISSION_LABELS[car.transmission]}`,
            }))}
            notFoundContent="Немає доступних автомобілів цього інструктора"
          />
        </Form.Item>
        <Form.Item label="Дата" name="date" rules={[{ required: true, message: 'Оберіть дату' }]}>
          <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
        </Form.Item>
        <Form.Item
          label="Час початку"
          name="time"
          rules={[{ required: true, message: 'Оберіть час' }]}
        >
          <TimePicker style={{ width: '100%' }} format="HH:mm" minuteStep={5} needConfirm={false} />
        </Form.Item>
        <Form.Item
          label="Тривалість, хв"
          name="durationMin"
          rules={[
            { required: true, message: 'Вкажіть тривалість' },
            { type: 'number', min: 15, max: 240, message: 'Від 15 до 240 хвилин' },
          ]}
        >
          <InputNumber min={15} max={240} step={15} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          label="Місце зустрічі"
          name="meetingPlace"
          rules={[
            { required: true, message: 'Вкажіть місце зустрічі' },
            { max: 255, message: 'Максимум 255 символів' },
          ]}
        >
          <Input placeholder="Автодром, вул. Промислова, 5" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
