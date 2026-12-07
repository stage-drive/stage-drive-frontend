import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, renderWithProviders, screen, waitFor } from '../../../test-utils';
import { InviteAdminPage } from '@/modules/invitations/pages/InviteAdminPage';

const {
  mockInvite,
  mockCancelInvitation,
  mockResendInvitation,
  mockGetMembers,
  mockRefetch,
} = vi.hoisted(() => ({
  mockInvite: vi.fn(),
  mockCancelInvitation: vi.fn(),
  mockResendInvitation: vi.fn(),
  mockGetMembers: vi.fn(),
  mockRefetch: vi.fn(),
}));

vi.mock('@/store/api/endpoints/invitationsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/store/api/endpoints/invitationsApi')>();
  return {
    ...actual,
    useSendInvitationMutation: () => [mockInvite, { isLoading: false }],
    useCancelInvitationMutation: () => [mockCancelInvitation, { isLoading: false }],
    useResendInvitationMutation: () => [mockResendInvitation, { isLoading: false }],
  };
});

vi.mock('@/store/api/endpoints/usersApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/store/api/endpoints/usersApi')>();
  return {
    ...actual,
    useGetOrganizationMembersQuery: mockGetMembers,
  };
});

describe('InviteAdminPage', () => {
  beforeEach(() => {
    mockInvite.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({}) });
    mockCancelInvitation.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({}) });
    mockResendInvitation.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({}) });
    mockRefetch.mockReset();
    mockGetMembers.mockReset().mockReturnValue({
      data: { users: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } },
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: mockRefetch,
    });
  });

  it('renders Open Modal button', () => {
    renderWithProviders(<InviteAdminPage />);

    expect(screen.getByRole('button', { name: /Додати адміністратора/ })).toBeInTheDocument();
  });

  it('shows invitation form when modal is opened', async () => {
    const user = userEvent.setup();
    renderWithProviders(<InviteAdminPage />);

    await user.click(screen.getByRole('button', { name: /Додати адміністратора/ }));

    expect(screen.getByLabelText("Ім'я та по батькові")).toBeInTheDocument();
    expect(screen.getByLabelText('Прізвище')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Номер телефону')).toBeInTheDocument();
  });

  it('shows validation errors when submitting empty form', async () => {
    const user = userEvent.setup();
    renderWithProviders(<InviteAdminPage />);

    await user.click(screen.getByRole('button', { name: /Додати адміністратора/ }));
    await user.click(screen.getByRole('button', { name: /Надіслати запрошення/ }));

    expect(await screen.findByText("Введіть ім'я")).toBeInTheDocument();
    expect(screen.getByText('Введіть прізвище')).toBeInTheDocument();
    expect(screen.getByText('Введіть email')).toBeInTheDocument();
    expect(mockInvite).not.toHaveBeenCalled();
  });

  it('sends invitation with form values', async () => {
    const user = userEvent.setup();
    renderWithProviders(<InviteAdminPage />);

    await user.click(screen.getByRole('button', { name: /Додати адміністратора/ }));

    fireEvent.change(screen.getByLabelText("Ім'я та по батькові"), {
      target: { value: 'Eduard' },
    });
    fireEvent.change(screen.getByLabelText('Прізвище'), { target: { value: 'Bilan' } });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'eduard@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Номер телефону'), {
      target: { value: '0501234567' },
    });

    await user.click(screen.getByRole('button', { name: /Надіслати запрошення/ }));

    await waitFor(() => {
      expect(mockInvite).toHaveBeenCalledWith({
        firstName: 'Eduard',
        lastName: 'Bilan',
        email: 'eduard@example.com',
        phone: '+380501234567',
        role: 'ADMIN',
      });
    });
  });

  it('shows success message after invitation is sent', async () => {
    const user = userEvent.setup();
    renderWithProviders(<InviteAdminPage />);

    await user.click(screen.getByRole('button', { name: /Додати адміністратора/ }));

    fireEvent.change(screen.getByLabelText("Ім'я та по батькові"), {
      target: { value: 'Eduard' },
    });
    fireEvent.change(screen.getByLabelText('Прізвище'), { target: { value: 'Bilan' } });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'eduard@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Номер телефону'), {
      target: { value: '+380991234567' },
    });

    await user.click(screen.getByRole('button', { name: /Надіслати запрошення/ }));

    expect(await screen.findByText('Запрошення адміністратору надіслано')).toBeInTheDocument();
  });

  it('shows error message when invitation request fails', async () => {
    const user = userEvent.setup();
    mockInvite.mockReturnValueOnce({
      unwrap: () => Promise.reject({ data: { message: 'API error' } }),
    });

    renderWithProviders(<InviteAdminPage />);

    await user.click(screen.getByRole('button', { name: /Додати адміністратора/ }));

    fireEvent.change(screen.getByLabelText("Ім'я та по батькові"), {
      target: { value: 'Eduard' },
    });
    fireEvent.change(screen.getByLabelText('Прізвище'), { target: { value: 'Bilan' } });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'eduard@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Номер телефону'), {
      target: { value: '+380991234567' },
    });

    await user.click(screen.getByRole('button', { name: /Надіслати запрошення/ }));

    expect(await screen.findByText('API error')).toBeInTheDocument();
  });
});
