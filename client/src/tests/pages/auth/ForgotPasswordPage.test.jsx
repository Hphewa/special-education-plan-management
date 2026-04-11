import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ForgotPasswordPage from '../../../pages/ForgotPasswordPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { post: vi.fn() },
}));
import api from '../../../lib/api.js';

function renderPage() {
  return render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>
  );
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the heading', () => {
    renderPage();
    expect(screen.getByText('Request a reset link')).toBeInTheDocument();
  });

  it('renders the email input', () => {
    renderPage();
    expect(screen.getByPlaceholderText('name@example.com')).toBeInTheDocument();
  });

  it('renders the Send reset link button', () => {
    renderPage();
    expect(document.querySelector('button[type="submit"]').textContent).toBe('Send reset link');
  });

  it('shows validation error for empty email', async () => {
    renderPage();
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText(/please enter your email/i)).toBeInTheDocument();
    });
  });

  it('shows validation error for invalid email format', async () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText('name@example.com'), {
      target: { value: 'bademail' },
    });
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email/i)).toBeInTheDocument();
    });
  });

  it('calls api.post on valid email submit', async () => {
    api.post.mockResolvedValue({ data: { message: 'Reset link sent.' } });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('name@example.com'), {
      target: { value: 'teacher@school.com' },
    });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'teacher@school.com' });
    });
  });

  it('shows success message after successful submit', async () => {
    api.post.mockResolvedValue({ data: { message: 'Reset link sent.' } });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('name@example.com'), {
      target: { value: 'teacher@school.com' },
    });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText('Reset link sent.')).toBeInTheDocument();
    });
  });

  it('shows error message when API call fails', async () => {
    api.post.mockRejectedValue({ response: { data: { message: 'Server error' } } });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('name@example.com'), {
      target: { value: 'teacher@school.com' },
    });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText('Server error')).toBeInTheDocument();
    });
  });

  it('shows Sending... while request is in progress', async () => {
    api.post.mockImplementation(() => new Promise(() => {}));
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('name@example.com'), {
      target: { value: 'teacher@school.com' },
    });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(document.querySelector('button[type="submit"]').textContent).toBe('Sending...');
    });
  });
});
