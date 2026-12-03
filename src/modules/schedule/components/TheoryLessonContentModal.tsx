import { Alert, Button, Empty, Flex, Modal, Skeleton, Typography } from 'antd';
import { useGetTheoryLessonContentQuery } from '@/store/api/endpoints/lessonsApi';

const { Text, Paragraph, Title } = Typography;

interface TheoryLessonContentModalProps {
  lessonId: string | null;
  onClose: () => void;
}

export const TheoryLessonContentModal = ({ lessonId, onClose }: TheoryLessonContentModalProps) => {
  const open = Boolean(lessonId);
  const { data, isLoading, isError, refetch } = useGetTheoryLessonContentQuery(lessonId ?? '', {
    skip: !lessonId,
  });

  return (
    <Modal
      centered
      title="Матеріали заняття"
      open={open}
      footer={null}
      onCancel={onClose}
      destroyOnHidden
      width={640}
    >
      {isLoading ? <Skeleton active paragraph={{ rows: 5 }} /> : null}

      {isError ? (
        <Alert
          type="error"
          showIcon
          title="Не вдалося завантажити контент"
          action={
            <Button type="link" size="small" onClick={() => void refetch()}>
              Спробувати ще
            </Button>
          }
        />
      ) : null}

      {!isLoading && !isError && data ? (
        <Flex vertical gap={12}>
          <Alert
            type="info"
            showIcon
            title="Матеріали уроку курсу"
            description="Відео і посилання, зокрема YouTube, студент дивиться сам. Очне заняття проходить в аудиторії за розкладом."
          />
          <div>
            <Title level={5} style={{ margin: 0 }}>
              {data.title}
            </Title>
            {data.description ? (
              <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                {data.description}
              </Paragraph>
            ) : null}
          </div>

          {data.materials.length === 0 ? (
            <Empty description="До цього заняття ще не прив’язано матеріалів" />
          ) : (
            <Flex vertical gap={10}>
              {data.materials.map((material) => (
                <div key={material.id}>
                  <Text strong>
                    {material.type ? `[${material.type}] ` : null}
                    {material.title}
                  </Text>
                  {material.url ? (
                    <div>
                      <a href={material.url} target="_blank" rel="noreferrer">
                        {material.url}
                      </a>
                    </div>
                  ) : null}
                  {material.content ? (
                    <Paragraph type="secondary" style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                      {material.content}
                    </Paragraph>
                  ) : null}
                </div>
              ))}
            </Flex>
          )}
        </Flex>
      ) : null}
    </Modal>
  );
};
