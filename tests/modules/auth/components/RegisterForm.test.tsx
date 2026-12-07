import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { fireEvent, renderWithProviders, screen, waitFor } from '../../../test-utils';
import { RegisterForm } from '@/modules/auth/components/RegisterForm';

const { mockRegister, mockNavigate, mockCheckEmail, mockValidateFields } = vi.hoisted(() => ({
  mockRegister: vi.fn(),
  mockNavigate: vi.fn(),
  mockCheckEmail: vi.fn(),
  mockValidateFields: vi.fn(),
}));

vi.mock('@/store/api/endpoints/authApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/store/api/endpoints/authApi')>();
  return {
    ...actual,
    useRegisterMutation: () => [mockRegister, { isLoading: false }],
    useCheckRegistrationEmailMutation: () => [mockCheckEmail, { isLoading: false }],
    useValidateRegistrationFieldsMutation: () => [mockValidateFields, { isLoading: false }],
  };
});

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

async function fillRequiredFields(
  user: ReturnType<typeof userEvent.setup>,
  overrides: { password?: string; confirmation?: string } = {}
) {
  fireEvent.change(screen.getByLabelText('Назва автошколи'), {
    target: { value: 'Автошкола Драйв' },
  });
  fireEvent.change(screen.getByLabelText("Ім'я"), { target: { value: 'Олександр' } });
  fireEvent.change(screen.getByLabelText('Прізвище'), { target: { value: 'Шевченко' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
  fireEvent.change(screen.getByLabelText('Пароль'), {
    target: { value: overrides.password ?? 'ValidPass123!' },
  });
  fireEvent.change(screen.getByLabelText('Підтвердження пароля'), {
    target: { value: overrides.confirmation ?? 'ValidPass123!' },
  });
  await user.click(screen.getByRole('checkbox'));
}

describe('RegisterForm', () => {
  beforeEach(() => {
    mockRegister.mockReset();
    mockNavigate.mockReset();
    mockCheckEmail.mockReset();
    mockValidateFields.mockReset();
    mockCheckEmail.mockReturnValue({ unwrap: () => Promise.resolve({ available: true }) });
    mockValidateFields.mockReturnValue({
      unwrap: () => Promise.resolve({ valid: true }),
    });
  });

  it('renders the registration form', () => {
    renderWithProviders(<RegisterForm />);

    expect(screen.getByText('Реєстрація автошколи')).toBeInTheDocument();
    expect(screen.getByLabelText('Назва автошколи')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Зареєструватися' })).toBeInTheDocument();
  });

  it('shows the backend message under email when the address is already taken', async () => {
    const user = userEvent.setup();
    mockCheckEmail.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          data: {
            errors: [{ field: 'email', message: 'Користувач з таким email уже існує.' }],
          },
        }),
    });
    renderWithProviders(<RegisterForm />);

    await user.type(screen.getByLabelText('Email'), 'owner@example.com');
    await user.tab();

    expect(await screen.findByText('Користувач з таким email уже існує.')).toBeInTheDocument();
    expect(mockCheckEmail).toHaveBeenCalledWith({ email: 'owner@example.com' });
  });

  it('blocks submit and shows errors when school name and person name are empty', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />);

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'ValidPass123!' } });
    fireEvent.change(screen.getByLabelText('Підтвердження пароля'), {
      target: { value: 'ValidPass123!' },
    });
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }));

    expect(await screen.findByText('Будь ласка, введіть назву автошколи')).toBeInTheDocument();
    expect(screen.getByText("Будь ласка, введіть ім'я")).toBeInTheDocument();
    expect(screen.getByText('Будь ласка, введіть прізвище')).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('blocks submit when required fields are cleared', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />);

    fireEvent.change(screen.getByLabelText('Назва автошколи'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText("Ім'я"), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Прізвище'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'ValidPass123!' } });
    fireEvent.change(screen.getByLabelText('Підтвердження пароля'), {
      target: { value: 'ValidPass123!' },
    });
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }));

    expect(await screen.findByText('Будь ласка, введіть назву автошколи')).toBeInTheDocument();
    expect(screen.getByText("Будь ласка, введіть ім'я")).toBeInTheDocument();
    expect(screen.getByText('Будь ласка, введіть прізвище')).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('blocks submit when required name fields contain only spaces', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />);

    fireEvent.change(screen.getByLabelText('Назва автошколи'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText("Ім'я"), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Прізвище'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'ValidPass123!' } });
    fireEvent.change(screen.getByLabelText('Підтвердження пароля'), {
      target: { value: 'ValidPass123!' },
    });
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }));

    expect(await screen.findByText('Будь ласка, введіть назву автошколи')).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('shows a validation error when passwords do not match', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />);

    await fillRequiredFields(user, {
      password: 'ValidPass123!',
      confirmation: 'OtherPass123!',
    });
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }));

    expect(await screen.findByText('Паролі не збігаються!')).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('stores tokens and navigates after a successful registration', async () => {
    const user = userEvent.setup();
    mockRegister.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
          user: { id: '1', role: 'OWNER' },
        }),
    });

    renderWithProviders(<RegisterForm />);
    await fillRequiredFields(user);
    fireEvent.change(screen.getByLabelText("Номер телефону (необов'язково)"), {
      target: { value: '0501234567' },
    });
    await user.click(screen.getByRole('button', { name: 'Зареєструватися' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalled();
    });

    expect(localStorage.getItem('token')).toBe('access-token');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-token');
    expect(mockRegister).toHaveBeenCalledWith(expect.objectContaining({ phone: '+380501234567' }));
    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
  }, 10000);
});
