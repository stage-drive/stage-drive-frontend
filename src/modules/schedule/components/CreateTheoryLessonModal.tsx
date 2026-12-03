import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Typography,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useGetCourseQuery } from '@/store/api/endpoints/coursesApi';
import { useGetGroupsQuery } from '@/store/api/endpoints/groupsApi';
import { useGetTheoryLessonsQuery } from '@/store/api/endpoints/lessonsApi';
import {
  formatGroupPeriodLabel,
  isOutsideGroupPeriod,
} from '@/modules/schedule/utils/groupPeriod';

const { Text } = Typography;

const isPastDay = (value: Dayjs) => value.endOf('day').isBefore(dayjs());

const disabledFutureTime = (value: Dayjs | null) => {
  if (!value || !value.isSame(dayjs(), 'day')) {
    return {};
  }
  const now = dayjs();
  return {
    disabledHours: () => Array.from({ length: now.hour() }, (_, hour) => hour),
    disabledMinutes: (selectedHour: number) =>
      selectedHour === now.hour()
        ? Array.from({ length: now.minute() + 1 }, (_, minute) => minute)
        : [],
  };
};

export interface CreateTheoryLessonFormValues {
  groupId: string;
  courseLessonId: string;
  topic: string;
  scheduledAt: Dayjs;
  durationMin?: number;
  classroom: string;
}

interface CreateTheoryLessonModalProps {
  open: boolean;
  isSending: boolean;
  onClose: () => void;
  onSubmit: (values: CreateTheoryLessonFormValues) => void;
}

export const CreateTheoryLessonModal = ({
  open,
  isSending,
  onClose,
  onSubmit,
}: CreateTheoryLessonModalProps) => {
  const navigate = useNavigate();
  const [form] = Form.useForm<CreateTheoryLessonFormValues>();
  const groupId = Form.useWatch('groupId', form);
  const { data, isLoading } = useGetGroupsQuery(undefined, { skip: !open });
  const groups = (data?.groups ?? []).filter(
    (group) => group.status === 'PLANNED' || group.status === 'ACTIVE',
  );
  const selectedGroup = groups.find((group) => group.id === groupId);
  const courseId = selectedGroup?.course?.id;
  const courseQuery = useGetCourseQuery(courseId ?? '', { skip: !open || !courseId });
  const groupTheoryQuery = useGetTheoryLessonsQuery(
    { groupId },
    { skip: !open || !groupId },
  );
  const courseArchived = courseQuery.data?.status === 'ARCHIVED';
  const occupiedCourseLessonIds = new Set(
    (groupTheoryQuery.data?.items ?? [])
      .filter((lesson) => lesson.status !== 'CANCELLED')
      .map((lesson) => lesson.courseLesson?.id)
      .filter((id): id is string => Boolean(id)),
  );
  const isArchivedLesson = (lesson: {
    status?: string;
    publicationStatus?: string;
  }) => lesson.status === 'ARCHIVED' || lesson.publicationStatus === 'ARCHIVED';
  const lessons = courseArchived
    ? []
    : (courseQuery.data?.chapters ?? [])
        .slice()
        .sort((left, right) => left.position - right.position)
        .flatMap((chapter) =>
          (chapter.lessons ?? [])
            .filter((lesson) => !isArchivedLesson(lesson))
            .slice()
            .sort((left, right) => left.position - right.position)
            .map((lesson) => {
              const occupied = occupiedCourseLessonIds.has(lesson.id);
              return {
                id: lesson.id,
                title: lesson.title,
                label: occupied
                  ? `${chapter.title} — ${lesson.title} (уже в розкладі)`
                  : `${chapter.title} — ${lesson.title}`,
                disabled: occupied,
              };
            }),
        );
  const courseName = selectedGroup?.course?.name ?? courseQuery.data?.name ?? 'курс';
  const groupPeriodLabel = formatGroupPeriodLabel(
    selectedGroup?.startDate,
    selectedGroup?.endDate,
  );

  const close = () => {
    form.resetFields();
    onClose();
  };

  const openCourseEditor = () => {
    if (!courseId) return;
    close();
    navigate(`/admin/theory/${courseId}`);
  };

  return (
    <Modal
      centered
      title="Нове теоретичне заняття"
      open={open}
      okText="Створити"
      cancelText="Скасувати"
      confirmLoading={isSending}
      okButtonProps={{ disabled: Boolean(groupId) && (!courseId || lessons.length === 0) }}
      onCancel={close}
      onOk={() =>
        void form.validateFields().then((values) => {
          const lesson = lessons.find((item) => item.id === values.courseLessonId);
          if (!lesson) return;
          onSubmit({
            ...values,
            topic: lesson.label,
          });
        })
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical" initialValues={{ durationMin: 90 }}>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="Очне заняття в розкладі"
          description="Оберіть групу, аудиторію, дату і урок курсу. Відео YouTube додайте в матеріали уроку в теоретичному курсі."
        />
        <Form.Item
          label="Група"
          name="groupId"
          rules={[{ required: true, message: 'Оберіть групу' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            loading={isLoading}
            options={groups.map((group) => ({ value: group.id, label: group.name }))}
            placeholder="Оберіть групу"
            onChange={() => form.resetFields(['courseLessonId'])}
          />
        </Form.Item>
        {groupId && !courseId ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title="Групі ще не призначено курс"
            description="Спочатку відкрийте навчальну групу і призначте теоретичний курс."
          />
        ) : null}
        {courseId && courseArchived ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title={`Курс «${courseName}» в архіві`}
            description="«Видалити курс» лише архівує його — з групи він не зникає сам. Призначте групі новий активний курс або зніміть цей у картці групи → «Курс»."
          />
        ) : null}
        {courseQuery.isError ? (
          <Alert
            type="error"
            showIcon
            title="Не вдалося завантажити уроки курсу"
            style={{ marginBottom: 16 }}
          />
        ) : null}
        {courseId &&
        !courseArchived &&
        !courseQuery.isLoading &&
        !courseQuery.isError &&
        lessons.length === 0 ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title={`У курсі «${courseName}» немає доступних уроків`}
            description={
              <Stack>
                <Text>
                  Додайте теми й уроки або перевірте, що їх не архівовано. У розкладі обирають лише
                  активні уроки.
                </Text>
                <Button type="primary" onClick={openCourseEditor}>
                  Відкрити курс
                </Button>
              </Stack>
            }
          />
        ) : null}
        <Form.Item
          label="Урок"
          name="courseLessonId"
          extra={
            courseId
              ? `Урок з курсу «${courseName}» (тема — урок).`
              : 'Спочатку оберіть групу з призначеним курсом.'
          }
          rules={[
            { required: true, message: 'Оберіть урок' },
            {
              validator: async (_, value: string) => {
                if (value && occupiedCourseLessonIds.has(value)) {
                  throw new Error('Цей урок уже стоїть у розкладі групи');
                }
              },
            },
          ]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            disabled={!courseId || lessons.length === 0}
            loading={courseQuery.isLoading || groupTheoryQuery.isLoading}
            options={lessons.map((lesson) => ({
              value: lesson.id,
              label: lesson.label,
              disabled: lesson.disabled,
            }))}
            placeholder={
              !courseId
                ? 'Спочатку оберіть групу'
                : lessons.length === 0
                  ? 'Спочатку додайте теми і уроки'
                  : 'Оберіть урок'
            }
          />
        </Form.Item>
        <Form.Item
          label="Аудиторія"
          name="classroom"
          rules={[
            { required: true, whitespace: true, message: 'Вкажіть аудиторію' },
            { max: 120, message: 'Максимум 120 символів' },
          ]}
          extra="Обовʼязково для офлайн-заняття."
        >
          <Input placeholder="Наприклад: Аудиторія 12" maxLength={120} />
        </Form.Item>
        <Form.Item
          label="Початок"
          name="scheduledAt"
          extra={
            groupPeriodLabel
              ? `Лише в межах періоду групи: ${groupPeriodLabel}`
              : undefined
          }
          rules={[
            { required: true, message: 'Оберіть дату і час' },
            {
              validator: async (_, value: Dayjs | null) => {
                if (!value) return;
                if (!value.isAfter(dayjs())) {
                  throw new Error('Заняття можна створити лише на майбутній час');
                }
                if (
                  isOutsideGroupPeriod(
                    value,
                    selectedGroup?.startDate,
                    selectedGroup?.endDate,
                  )
                ) {
                  throw new Error(
                    groupPeriodLabel
                      ? `Дата виходить за період навчання групи (${groupPeriodLabel})`
                      : 'Дата виходить за період навчання групи',
                  );
                }
              },
            },
          ]}
        >
          <DatePicker
            showTime
            style={{ width: '100%' }}
            format="DD.MM.YYYY HH:mm"
            disabledDate={(date) =>
              isPastDay(date) ||
              isOutsideGroupPeriod(date, selectedGroup?.startDate, selectedGroup?.endDate)
            }
            disabledTime={disabledFutureTime}
            showNow={false}
          />
        </Form.Item>
        <Form.Item label="Тривалість (хв)" name="durationMin">
          <InputNumber min={15} max={240} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

function Stack({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>;
}
