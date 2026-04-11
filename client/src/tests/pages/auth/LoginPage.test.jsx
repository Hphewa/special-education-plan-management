import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import LoginPage from '../../../pages/LoginPage.jsx';

function renderLogin(authOverrides = {}) {
  const login = vi.fn();
  const authValue = { isAuthenticated: false, login, ...authOverrides };
  render(
    <MemoryRouter>
      <AuthContext.Provider value={authValue}>
        <LoginPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
  return { login: authValue.login };
}

// AuthPageFrame renders a nav "Login" ghost button AND the form submit "Login" button.
// Select the submit button specifically to avoid ambiguity.
function getSubmitButton() {
  return document.querySelector('button[type="submit"]');
}

describe('LoginPage', () => {
  it('renders the sign in heading', () => {
    renderLogin();
    expect(screen.getByText('Sign in to BrightPath')).toBeInTheDocument();
  });

  it('renders email and password fields', () => {
    renderLogin();
    expect(screen.getByPlaceholderText('name@gmail.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument();
  });

  it('renders the Login submit button', () => {
    renderLogin();
    expect(getSubmitButton()).not.toBeNull();
    expect(getSubmitButton().textContent).toBe('Login');
  });

  it('renders the Forgot password link', () => {
    renderLogin();
    expect(screen.getByText('Forgot password?')).toBeInTheDocument();
  });

  it('shows validation error when email is empty on submit', async () => {
    renderLogin();
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText(/please enter your email/i)).toBeInTheDocument();
    });
  });

  it('shows validation error for invalid email format', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('name@gmail.com'), {
      target: { value: 'notanemail' },
    });
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email/i)).toBeInTheDocument();
    });
  });

  it('shows validation error when password is empty on submit', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('name@gmail.com'), {
      target: { value: 'user@test.com' },
    });
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText(/please enter your password/i)).toBeInTheDocument();
    });
  });

  it('calls login with email and password on valid submit', async () => {
    const login = vi.fn().mockResolvedValue(undefined);
    renderLogin({ login });

    fireEvent.change(screen.getByPlaceholderText('name@gmail.com'), {
      target: { value: 'teacher@school.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'Password@1' },
    });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith('teacher@school.com', 'Password@1');
    });
  });

  it('shows error message when login fails', async () => {
    const login = vi.fn().mockRejectedValue({
      response: { data: { message: 'Invalid credentials' } },
    });
    renderLogin({ login });

    fireEvent.change(screen.getByPlaceholderText('name@gmail.com'), {
      target: { value: 'teacher@school.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'WrongPass@1' },
    });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(screen.getByText(/invalid email address or password/i)).toBeInTheDocument();
    });
  });

  it('shows Signing in... while login is in progress', async () => {
    const login = vi.fn(() => new Promise(() => {}));
    renderLogin({ login });

    fireEvent.change(screen.getByPlaceholderText('name@gmail.com'), {
      target: { value: 'teacher@school.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'Password@1' },
    });
    fireEvent.submit(document.querySelector('form'));

    await waitFor(() => {
      expect(getSubmitButton().textContent).toBe('Signing in...');
    });
  });
});
