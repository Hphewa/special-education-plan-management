import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import ChangePasswordPage from '../../../pages/ChangePasswordPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { put: vi.fn() },
}));
import api from '../../../lib/api.js';

function renderPage(user = { fullName: 'Jane Teacher', role: 'TEACHER' }) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <ChangePasswordPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

function getSubmit() {
  return document.querySelector('button[type="submit"]');
}

describe('ChangePasswordPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByText('Change your password')).toBeInTheDocument();
  });

  it('shows the logged-in user name', () => {
    renderPage();
    expect(screen.getByText(/Jane Teacher/)).toBeInTheDocument();
  });

  it('renders 3 password fields', () => {
    renderPage();
    expect(document.querySelectorAll('input[type="password"]')).toHaveLength(3);
  });

  it('renders the Save password button', () => {
    renderPage();
    expect(getSubmit().textContent).toBe('Save password');
  });

  it('renders Back to profile link', () => {
    renderPage();
    expect(screen.getByText(/back to profile/i)).toBeInTheDocument();
  });

  it('shows error when current password is empty', async () => {
    renderPage();
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText(/please enter your current password/i)).toBeInTheDocument();
    });
  });

  it('shows error when new password is weak', async () => {
    renderPage();
    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'oldpass' } });
    fireEvent.change(inputs[1], { target: { value: 'weak' } });
    fireEvent.change(inputs[2], { target: { value: 'weak' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    });
  });

  it('shows error when passwords do not match', async () => {
    renderPage();
    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'OldPass@1' } });
    fireEvent.change(inputs[1], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[2], { target: { value: 'Different@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('calls api.put with correct data on valid submit', async () => {
    api.put.mockResolvedValue({ data: { message: 'Password updated.' } });
    renderPage();

    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'OldPass@1' } });
    fireEvent.change(inputs[1], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[2], { target: { value: 'NewPass@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/auth/change-password', {
        currentPassword: 'OldPass@1',
        newPassword: 'NewPass@1',
      });
    });
  });

  it('shows success message after successful update', async () => {
    api.put.mockResolvedValue({ data: { message: 'Password updated.' } });
    renderPage();

    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'OldPass@1' } });
    fireEvent.change(inputs[1], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[2], { target: { value: 'NewPass@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText('Password updated.')).toBeInTheDocument();
    });
  });

  it('shows error message when API call fails', async () => {
    api.put.mockRejectedValue({ response: { data: { message: 'Wrong current password.' } } });
    renderPage();

    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'WrongOld@1' } });
    fireEvent.change(inputs[1], { target: { value: 'NewPass@1' } });
    fireEvent.change(inputs[2], { target: { value: 'NewPass@1' } });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText('Wrong current password.')).toBeInTheDocument();
    });
  });
});
