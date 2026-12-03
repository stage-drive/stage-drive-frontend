import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Flex,
  Form,
  InputNumber,
  Skeleton,
  Typography,
} from 'antd';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  useGetCurrentCourseQuery,
  useSaveCourseTestResultMutation,
} from '@/store/api/endpoints/coursesApi';
import {
  resolveStudentGroupId,
  useGetMyStudentProfileQuery,
} from '@/store/api/endpoints/studentsApi';
import { useGetStudentDashboardQuery } from '@/store/api/endpoints/dashboardApi';

const { Text, Title } = Typography;

const PASS_SCORE = 60;

type StudySection = 'theory' | 'tests' | 'practice';

const SECTION_TITLES: Record<StudySection, string> = {
  theory: 'Теоретичний курс',
  tests: 'Тести',
  practice: 'Практичні заняття',
};

interface StudentStudySectionPageProps {
  section: StudySection;
}

interface TestFormValues {
  score: number;
}

export const StudentStudySectionPage = ({ section }: StudentStudySectionPageProps) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<TestFormValues>();
  const score = Form.useWatch('score', form);
  const { data: card, isLoading, isError, refetch } = useGetMyStudentProfileQuery();
  const { data: dashboard } = useGetStudentDashboardQuery();
  const profile = card?.student;
  const groupId =
    resolveStudentGroupId(profile) ?? dashboard?.groups[0]?.id ?? undefined;
  const blocked = section === 'practice' ? !profile?.instructorId : !groupId;

  const { data: currentCourse, isLoading: courseLoading } = useGetCurrentCourseQuery(undefined, {
    skip: section !== 'tests' || blocked || !groupId,
  });
  const courseId = (currentCourse as { id?: string } | undefined)?.id ?? '';
  const courseName = (currentCourse as { name?: string } | undefined)?.name ?? null;
  const [saveTest, { isLoading: isSaving }] = useSaveCourseTestResultMutation();

  useEffect(() => {
    if (section !== 'tests') return;
    form.setFieldsValue({ score: 0 });
  }, [form, section]);

  if (isLoading || (section === 'tests' && !blocked && courseLoading)) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 3 }} />
      </Card>
    );
  }

  if (isError || !card) {
    return (
      <Alert
        type="error"
        showIcon
        title="Не вдалося завантажити дані навчання"
        action={
          <Button type="link" size="small" onClick={() => void refetch()}>
            Спробувати ще
          </Button>
        }
      />
    );
  }

  const passedPreview = typeof score === 'number' ? score >= PASS_SCORE : false;

  return (
    <Flex vertical gap={16}>
      <Title level={3} style={{ margin: 0 }}>
        {SECTION_TITLES[section]}
      </Title>
      {blocked ? (
        <Alert
          type="info"
          showIcon
          title={
            section === 'practice'
              ? 'Допуск до практики ще не відкрито.'
              : 'Вас ще не додано до навчальної групи.'
          }
          description={
            section === 'practice'
              ? 'Розділ відкриється після того, як адміністратор призначить інструктора та автомобіль.'
              : 'Теоретичний курс і тести закриті, доки вас не додадуть до групи з призначеним курсом.'
          }
        />
      ) : section === 'tests' ? (
        courseId ? (
          <Card>
            <Flex vertical gap={16}>
              <div>
                <Text strong>{courseName ?? 'Теоретичний курс'}</Text>
                <div>
                  <Text type="secondary">
                    Збережіть результат тесту. Прохідний бал — {PASS_SCORE}%.
                  </Text>
                </div>
              </div>
              <Form
                form={form}
                layout="vertical"
                onFinish={async (values) => {
                  const passed = values.score >= PASS_SCORE;
                  try {
                    await saveTest({
                      courseId,
                      body: { score: values.score, passed },
                    }).unwrap();
                    message.success(
                      passed
                        ? 'Тест збережено. Результат зараховано як успішний'
                        : 'Тест збережено. Результат не прохідний',
                    );
                  } catch (error: unknown) {
                    message.error(getApiErrorMessage(error, 'Не вдалося зберегти результат тесту'));
                  }
                }}
              >
                <Form.Item
                  label="Бал, %"
                  name="score"
                  rules={[
                    { required: true, message: 'Вкажіть бал' },
                    { type: 'number', min: 0, max: 100, message: 'Від 0 до 100' },
                  ]}
                >
                  <InputNumber min={0} max={100} style={{ width: '100%' }} />
                </Form.Item>
                <Text type="secondary">
                  Статус: {passedPreview ? 'пройдено' : 'не пройдено'} (поріг {PASS_SCORE}%)
                </Text>
                <Flex gap={8} wrap style={{ marginTop: 16 }}>
                  <Button type="primary" htmlType="submit" loading={isSaving}>
                    Зберегти результат
                  </Button>
                  <Link to="/student/theory">
                    <Button>До курсу</Button>
                  </Link>
                </Flex>
              </Form>
            </Flex>
          </Card>
        ) : (
          <Card>
            <Empty description="Немає опублікованого курсу для вашої групи" />
          </Card>
        )
      ) : (
        <Card>
          <Empty
            description={
              section === 'practice'
                ? 'Історія практичних занять з’явиться після підключення модуля практики'
                : 'Матеріали з’являться після підключення цього модуля'
            }
          />
        </Card>
      )}
    </Flex>
  );
};
