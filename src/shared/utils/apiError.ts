export const getApiErrorMessage = (error: unknown, fallback: string) => {
  const data = (error as {
    data?: { message?: string | string[]; errors?: Array<{ message?: string }> };
  }).data;
  if (Array.isArray(data?.message)) return data.message.join(', ');
  if (typeof data?.message === 'string' && data.message) return data.message;
  const details = data?.errors?.map((item) => item.message).filter((message): message is string =>
    Boolean(message),
  );
  if (details && details.length > 0) return details.join(', ');
  return fallback;
};
