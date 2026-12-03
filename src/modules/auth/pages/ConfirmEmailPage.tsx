import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Flex, Result, Spin, Typography } from 'antd';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useVerifyMyEmailMutation } from '@/store/api/endpoints/authApi';

const { Paragraph } = Typography;

export const ConfirmEmailPage = () => {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [verifyEmail] = useVerifyMyEmailMutation();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('Не вдалося підтвердити email');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMessage('У посиланні немає токена підтвердження');
      return;
    }

    void verifyEmail({ token })
      .unwrap()
      .then(() => setStatus('success'))
      .catch((error: unknown) => {
        setStatus('error');
        setErrorMessage(getApiErrorMessage(error, 'Не вдалося підтвердити email'));
      });
  }, [token, verifyEmail]);

  if (status === 'loading') {
    return (
      <Flex align="center" justify="center" style={{ minHeight: '60vh' }}>
        <Spin size="large" description="Підтвердження email..." />
      </Flex>
    );
  }

  if (status === 'success') {
    return (
      <Result
        status="success"
        title="Email підтверджено"
        subTitle="Новий email успішно активовано."
        extra={
          <Link to="/login">
            <Button type="primary">Увійти</Button>
          </Link>
        }
      />
    );
  }

  return (
    <Flex align="center" justify="center" style={{ minHeight: '60vh', padding: 24 }}>
      <Card style={{ maxWidth: 480, width: '100%' }}>
        <Alert type="error" showIcon title={errorMessage} />
        <Paragraph style={{ marginTop: 16 }}>
          Перевірте посилання з листа або запросіть зміну email ще раз у профілі.
        </Paragraph>
        <Link to="/login">
          <Button>На сторінку входу</Button>
        </Link>
      </Card>
    </Flex>
  );
};
