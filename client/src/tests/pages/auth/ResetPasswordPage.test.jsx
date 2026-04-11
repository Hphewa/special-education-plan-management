import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ResetPasswordPage from '../../../pages/ResetPasswordPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { post: vi.fn() },
}));
import api from '../../../lib/api.js';

function renderPage(search = '') {
  return render(
    <MemoryRouter initialEntries={[`/reset-password${search}`]}>
      <ResetPasswordPage />
    </MemoryRouter>
  );
}

function getSubmit() {
  return document.querySelector('button[type="submit"]');
}

describe('ResetPasswordPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the heading', () => {
    renderPage();
    expect(screen.getByText('Update your password')).toBeInTheDocument();
  });

  it('renders the Reset password button', () => {
    renderPage();
    expect(getSubmit().textContent).toBe('Reset password');
  });

  it('pre-fills email and token from URL search params', () => {
    renderPage('?email=user@test.com&token=abc123');
    expect(document.querySelector('input[autocomplete="email"]').value).toBe('user@test.com');
    expect(screen.getByPlaceholderText(/paste the token/i).value).toBe('abc123');
  });

  it('shows validation error when fields are empty on submit', async () => {
    renderPage();
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText(/please enter your email/i)).toBeInTheDocument();
    });
  });

  it('calls api.post with correct data on valid submit', async () => {
    api.post.mockResolvedValue({ data: { message: 'Password reset successful.' } });
    renderPage('?email=user@test.com&token=abc123');

    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[1], { target: { value: 'NewPass@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/reset-password', {
        email: 'user@test.com',
        token: 'abc123',
        newPassword: 'NewPass@1',
      });
    });
  });

  it('shows success message after reset', async () => {
    api.post.mockResolvedValue({ data: { message: 'Password reset successful.' } });
    renderPage('?email=user@test.com&token=abc123');

    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[1], { target: { value: 'NewPass@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText('Password reset successful.')).toBeInTheDocument();
    });
  });

  it('shows error when passwords do not match', async () => {
    renderPage('?email=user@test.com&token=abc123');
    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[1], { target: { value: 'DifferentPass@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('shows error when API call fails', async () => {
    api.post.mockRejectedValue({ response: { data: { message: 'Invalid token.' } } });
    renderPage('?email=user@test.com&token=badtoken');

    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[1], { target: { value: 'NewPass@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText('Invalid token.')).toBeInTheDocument();
    });
  });
});
