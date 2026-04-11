import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { AuthProvider } from '../../context/AuthContext.jsx';
import { useAuth } from '../../context/useAuth.jsx';

// Mock the api module so no real HTTP calls happen
vi.mock('../../lib/api.js', () => ({
  cancelActiveRequests: vi.fn(),
  isRequestCanceled: vi.fn(() => false),
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import api from '../../lib/api.js';
import { cancelActiveRequests } from '../../lib/api.js';

// A simple consumer component to read auth context values
function AuthDisplay() {
  const { isAuthenticated, user, booting } = useAuth();
  return (
    <div>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="user">{user ? user.id : 'none'}</span>
      <span data-testid="booting">{String(booting)}</span>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('starts unauthenticated when no token is stored', async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <AuthDisplay />
        </AuthProvider>
      );
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('false');
    expect(screen.getByTestId('user').textContent).toBe('none');
  });

  it('sets user after successful login', async () => {
    api.get.mockResolvedValue({ data: { user: { id: 'u1', _id: 'u1', role: 'TEACHER' } } });
    api.post.mockResolvedValue({
      data: { token: 'tok123', user: { id: 'u1', _id: 'u1', role: 'TEACHER' } },
    });

    let loginFn;
    function LoginConsumer() {
      const auth = useAuth();
      loginFn = auth.login;
      return <AuthDisplay />;
    }

    await act(async () => {
      render(
        <AuthProvider>
          <LoginConsumer />
        </AuthProvider>
      );
    });

    await act(async () => {
      await loginFn('teacher@school.com', 'Password@1');
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('true');
    expect(screen.getByTestId('user').textContent).toBe('u1');
  });

  it('clears user after logout', async () => {
    api.get.mockResolvedValue({ data: { user: { id: 'u1', _id: 'u1' } } });
    api.post.mockResolvedValue({
      data: { token: 'tok123', user: { id: 'u1', _id: 'u1' } },
    });

    let auth;
    function Consumer() {
      auth = useAuth();
      return <AuthDisplay />;
    }

    await act(async () => {
      render(
        <AuthProvider>
          <Consumer />
        </AuthProvider>
      );
    });

    await act(async () => {
      await auth.login('teacher@school.com', 'Password@1');
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('true');

    act(() => {
      auth.logout();
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('false');
    expect(screen.getByTestId('user').textContent).toBe('none');
    expect(localStorage.getItem('sep-token')).toBeNull();
    expect(cancelActiveRequests).toHaveBeenCalled();
  });
});
