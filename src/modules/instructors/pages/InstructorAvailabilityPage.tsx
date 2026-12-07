import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Card,
  DatePicker,
  Dropdown,
  Flex,
  Form,
  Input,
  Modal,
  Select,
  Skeleton,
  Table,
  Tag,
  TimePicker,
  Typography,
} from 'antd';
import {
  DeleteOutlined,
  EllipsisOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTableSelection,
} from '@/shared/hooks/useTableSelection';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useGetMeQuery } from '@/store/api/endpoints/authApi';
import {
  useCreateTimeOffMutation,
  useDeleteTimeOffMutation,
  useGetTimeOffQuery,
  useGetWorkingHoursQuery,
  useReplaceWorkingHoursMutation,
  type DayOfWeek,
  type TimeOffType,
  type WorkingHoursInterval,
} from '@/store/api/endpoints/instructorsApi';
import { useGetPracticeLessonsQuery } from '@/store/api/endpoints/lessonsApi';
import { useGetOrganizationMembersQuery } from '@/store/api/endpoints/usersApi';
import {
  addDays,
  buildPracticeSlotsPreview,
  PRACTICE_SLOT_DURATION_MIN,
  startOfWeek,
  weekTitle,
  type PracticeSlotPreview,
} from '@/modules/instructors/utils/practiceSlotsPreview';
import { boundsForView, todayKey } from '@/modules/schedule/utils/calendarRange';
import { personName } from '@/modules/practice/utils/practiceRules';

const { Title, Text } = Typography;

const SLOT_STATUS_LABELS: Record<PracticeSlotPreview['status'], string> = {
  FREE: 'Вільний',
  BOOKED: 'Зайнятий',
  TIME_OFF: 'Недоступність',
  PAST: 'Минулий',
};

const SLOT_STATUS_COLORS: Record<PracticeSlotPreview['status'], string> = {
  FREE: 'green',
  BOOKED: 'blue',
  TIME_OFF: 'orange',
  PAST: 'default',
};

const DAYS: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Пн',
  TUESDAY: 'Вт',
  WEDNESDAY: 'Ср',
  THURSDAY: 'Чт',
  FRIDAY: 'Пт',
  SATURDAY: 'Сб',
  SUNDAY: 'Нд',
};

interface InstructorAvailabilityPageProps {
  mode?: 'self' | 'admin';
}

interface IntervalFormRow {
  dayOfWeek: DayOfWeek;
  range?: [Dayjs, Dayjs];
}

export const InstructorAvailabilityPage = ({
  mode = 'self',
}: InstructorAvailabilityPageProps) => {
  const { message } = App.useApp();
  const { rowSelection } = useTableSelection();
  const { data: me } = useGetMeQuery();
  const { data: instructorsData } = useGetOrganizationMembersQuery(
    { role: 'INSTRUCTOR', status: 'ACTIVE', limit: 100 },
    { skip: mode !== 'admin' },
  );
  const [instructorId, setInstructorId] = useState<string>();
  const effectiveId = mode === 'self' ? me?.id : instructorId;
  const previewZone = 'Europe/Kyiv';
  const [weekCursor, setWeekCursor] = useState(() => todayKey(previewZone));

  const { data: workingHours, isLoading: hoursLoading } = useGetWorkingHoursQuery(effectiveId ?? '', {
    skip: !effectiveId,
  });
  const { data: timeOff = [], isLoading: timeOffLoading } = useGetTimeOffQuery(effectiveId ?? '', {
    skip: !effectiveId,
  });
  const timeZone = workingHours?.timezone ?? previewZone;
  const weekBounds = useMemo(
    () => boundsForView(weekCursor, 'week', timeZone),
    [weekCursor, timeZone],
  );
  const practiceQuery = useGetPracticeLessonsQuery(
    {
      ...weekBounds,
      instructorId: effectiveId,
      includeCancelled: false,
    },
    { skip: !effectiveId },
  );
  const [replaceHours, { isLoading: isSavingHours }] = useReplaceWorkingHoursMutation();
  const [createTimeOff, { isLoading: isCreatingTimeOff }] = useCreateTimeOffMutation();
  const [deleteTimeOff] = useDeleteTimeOffMutation();

  const [hoursForm] = Form.useForm<{ intervals: IntervalFormRow[] }>();
  const [timeOffOpen, setTimeOffOpen] = useState(false);
  const [timeOffForm] = Form.useForm<{
    type: TimeOffType;
    dates: [Dayjs, Dayjs];
    reason?: string;
  }>();

  const previewSlots = useMemo(
    () =>
      buildPracticeSlotsPreview({
        weekCursor,
        timeZone,
        intervals: workingHours?.intervals ?? [],
        lessons: practiceQuery.data?.items ?? [],
        timeOff,
      }),
    [weekCursor, timeZone, workingHours?.intervals, practiceQuery.data?.items, timeOff],
  );

  useEffect(() => {
    if (!workingHours) return;
    hoursForm.setFieldsValue({
      intervals: workingHours.intervals.map((interval) => ({
        dayOfWeek: interval.dayOfWeek,
        range: [
          dayjs(interval.start, 'HH:mm'),
          dayjs(interval.end === '24:00' ? '23:59' : interval.end, 'HH:mm'),
        ],
      })),
    });
  }, [workingHours, hoursForm]);

  const instructorOptions = useMemo(
    () =>
      (instructorsData?.users ?? []).map((user) => ({
        value: user.id,
        label: `${user.lastName} ${user.firstName}`,
      })),
    [instructorsData?.users],
  );

  const onSaveHours = async (values: { intervals: IntervalFormRow[] }) => {
    if (!effectiveId) return;
    const intervals: WorkingHoursInterval[] = (values.intervals ?? [])
      .filter((row) => row.dayOfWeek && row.range?.[0] && row.range?.[1])
      .map((row) => ({
        dayOfWeek: row.dayOfWeek,
        start: row.range![0].format('HH:mm'),
        end: row.range![1].format('HH:mm') === '23:59' ? '24:00' : row.range![1].format('HH:mm'),
      }));
    try {
      await replaceHours({ instructorId: effectiveId, body: { intervals } }).unwrap();
      message.success('Робочий графік збережено');
    } catch (err: unknown) {
      message.error(getApiErrorMessage(err, 'Не вдалося зберегти графік'));
    }
  };

  if (mode === 'admin' && !instructorId) {
    return (
      <Flex vertical gap={16}>
        <Title level={3} style={{ margin: 0 }}>
          Графік інструкторів
        </Title>
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Оберіть інструктора"
          style={{ maxWidth: 360 }}
          options={instructorOptions}
          onChange={setInstructorId}
        />
      </Flex>
    );
  }

  if (!effectiveId || hoursLoading || timeOffLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Title level={3} style={{ margin: 0 }}>
          {mode === 'admin' ? 'Графік інструктора' : 'Мій робочий графік'}
        </Title>
        {mode === 'admin' ? (
          <Select
            showSearch
            optionFilterProp="label"
            style={{ minWidth: 260 }}
            value={instructorId}
            options={instructorOptions}
            onChange={setInstructorId}
          />
        ) : null}
      </Flex>

      <Card title={`Робочі години (${workingHours?.timezone ?? 'Europe/Kyiv'})`}>
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          Кожен рядок — день і години, коли студенти можуть записуватися на практику.
        </Text>
        <Form form={hoursForm} layout="vertical" onFinish={(values) => void onSaveHours(values)}>
          <Form.List name="intervals">
            {(fields, { add, remove }) => (
              <Flex vertical gap={8} align="flex-start">
                {fields.map((field) => (
                  <Flex key={field.key} gap={8} wrap align="flex-start">
                    <Form.Item
                      {...field}
                      label={field.name === 0 ? 'День' : undefined}
                      name={[field.name, 'dayOfWeek']}
                      rules={[{ required: true, message: 'Оберіть день' }]}
                      style={{ marginBottom: 0, minWidth: 160 }}
                    >
                      <Select
                        options={DAYS.map((day) => ({ value: day, label: DAY_LABELS[day] }))}
                      />
                    </Form.Item>
                    <Form.Item
                      {...field}
                      label={field.name === 0 ? 'Години' : undefined}
                      name={[field.name, 'range']}
                      rules={[{ required: true, message: 'Оберіть години' }]}
                      style={{ marginBottom: 0 }}
                    >
                      <TimePicker.RangePicker format="HH:mm" placeholder={['Початок', 'Кінець']} />
                    </Form.Item>
                    <Button
                      danger
                      type="link"
                      style={{ marginTop: field.name === 0 ? 30 : 0 }}
                      onClick={() => remove(field.name)}
                    >
                      Видалити
                    </Button>
                  </Flex>
                ))}
                <Button icon={<PlusOutlined />} onClick={() => add({ dayOfWeek: 'MONDAY' })}>
                  Додати робочі години
                </Button>
              </Flex>
            )}
          </Form.List>
          <Button type="primary" htmlType="submit" loading={isSavingHours} style={{ marginTop: 16 }}>
            Зберегти графік
          </Button>
        </Form>
      </Card>

      <Card
        title="Нарізані практичні слоти (прев’ю)"
        extra={
          <Flex gap={8} align="center" wrap>
            <Button
              icon={<LeftOutlined />}
              onClick={() => setWeekCursor((cursor) => addDays(startOfWeek(cursor), -7))}
            />
            <Text>{weekTitle(weekCursor, timeZone)}</Text>
            <Button
              icon={<RightOutlined />}
              onClick={() => setWeekCursor((cursor) => addDays(startOfWeek(cursor), 7))}
            />
          </Flex>
        }
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          Слоти по {PRACTICE_SLOT_DURATION_MIN} хв з робочого графіка (як на бекенді). Студент бачить
          вільні і бронює сам. Тут адмін/інструктор бачить тиждень наперед.
        </Text>
        {practiceQuery.isError ? (
          <Alert type="warning" showIcon title="Не вдалося завантажити заняття для позначки «Зайнятий»" />
        ) : null}
        {previewSlots.length === 0 ? (
          <EmptySlots />
        ) : (
          <Table
            rowKey="id"
            size="small"
            pagination={false}
            loading={practiceQuery.isFetching}
            scroll={{ x: 560 }}
            dataSource={previewSlots}
            columns={[
              {
                title: 'Дата',
                dataIndex: 'dateKey',
                render: (value: string) =>
                  new Date(`${value}T12:00:00`).toLocaleDateString('uk-UA', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  }),
              },
              {
                title: 'Час',
                key: 'time',
                render: (_, row) =>
                  `${String(Math.floor(row.startMin / 60)).padStart(2, '0')}:${String(
                    row.startMin % 60,
                  ).padStart(2, '0')} – ${String(Math.floor(row.endMin / 60)).padStart(2, '0')}:${String(
                    row.endMin % 60,
                  ).padStart(2, '0')}`,
              },
              {
                title: 'Статус',
                dataIndex: 'status',
                render: (status: PracticeSlotPreview['status']) => (
                  <Tag color={SLOT_STATUS_COLORS[status]}>{SLOT_STATUS_LABELS[status]}</Tag>
                ),
              },
              {
                title: 'Студент',
                key: 'student',
                render: (_, row) =>
                  row.lesson?.student ? personName(row.lesson.student) : '—',
              },
            ]}
          />
        )}
      </Card>

      <Card
        title="Недоступність"
        extra={
          <Button type="primary" onClick={() => setTimeOffOpen(true)}>
            Додати
          </Button>
        }
      >
        {timeOff.length === 0 ? (
          <Text type="secondary">Записів немає</Text>
        ) : (
          <Table
            rowKey="id"
            rowSelection={rowSelection}
            scroll={{ x: 640 }}
            pagination={{
              pageSize: DEFAULT_TABLE_PAGE_SIZE,
              showSizeChanger: false,
            }}
            dataSource={timeOff}
            columns={[
              { title: 'Тип', dataIndex: 'type' },
              {
                title: 'Початок',
                dataIndex: 'startsAt',
                render: (value: string) => new Date(value).toLocaleString('uk-UA'),
              },
              {
                title: 'Кінець',
                dataIndex: 'endsAt',
                render: (value: string) => new Date(value).toLocaleString('uk-UA'),
              },
              {
                title: 'Причина',
                dataIndex: 'reason',
                render: (value: string | null) => value || '—',
              },
              {
                title: 'Дії',
                key: 'actions',
                width: 80,
                render: (_, row) => (
                  <Flex justify="end">
                    <Dropdown
                      trigger={['click']}
                      menu={{
                        items: [
                          {
                            key: 'delete',
                            icon: <DeleteOutlined />,
                            label: 'Видалити',
                            danger: true,
                          },
                        ],
                        onClick: ({ key }) => {
                          if (key !== 'delete') return;
                          void deleteTimeOff({ instructorId: effectiveId, timeOffId: row.id })
                            .unwrap()
                            .then(() => message.success('Запис видалено'))
                            .catch((err: unknown) =>
                              message.error(getApiErrorMessage(err, 'Не вдалося видалити')),
                            );
                        },
                      }}
                    >
                      <Button
                        type="text"
                        icon={<EllipsisOutlined />}
                        aria-label="Дії для запису недоступності"
                      />
                    </Dropdown>
                  </Flex>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal
        centered
        title="Додати недоступність"
        open={timeOffOpen}
        confirmLoading={isCreatingTimeOff}
        okText="Зберегти"
        cancelText="Скасувати"
        onCancel={() => setTimeOffOpen(false)}
        onOk={() =>
          void timeOffForm.validateFields().then(async (values) => {
            try {
              await createTimeOff({
                instructorId: effectiveId,
                body: {
                  type: values.type,
                  startDate: values.dates[0].format('YYYY-MM-DD'),
                  endDate: values.dates[1].format('YYYY-MM-DD'),
                  reason: values.reason?.trim() || undefined,
                },
              }).unwrap();
              message.success('Недоступність додано');
              setTimeOffOpen(false);
              timeOffForm.resetFields();
            } catch (err: unknown) {
              message.error(getApiErrorMessage(err, 'Не вдалося додати недоступність'));
            }
          })
        }
        destroyOnHidden
      >
        <Form form={timeOffForm} layout="vertical" initialValues={{ type: 'DAY_OFF' }}>
          <Form.Item label="Тип" name="type" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'DAY_OFF', label: 'Вихідний' },
                { value: 'VACATION', label: 'Відпустка' },
                { value: 'SICK_LEAVE', label: 'Лікарняний' },
                { value: 'OTHER', label: 'Інше' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Період" name="dates" rules={[{ required: true }]}>
            <DatePicker.RangePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="Причина" name="reason">
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      {!workingHours && !hoursLoading ? (
        <Alert type="info" showIcon title="Графік ще не задано. Додайте робочі години і збережіть." />
      ) : null}
    </Flex>
  );
};

function EmptySlots() {
  return <Text type="secondary">Немає слотів на цей тиждень — перевірте робочі години.</Text>;
}
