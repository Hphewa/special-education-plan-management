import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/authContext.js';
import ProfilePage from '../../pages/ProfilePage.jsx';

const mockUser = {
  _id: 'u1',
  id: 'u1',
  fullName: 'Jane Teacher',
  email: 'jane@school.com',
  username: 'janeteacher',
  role: 'TEACHER',
  phone: '0771234567',
  isActive: true,
};

const mockRefreshUser = vi.fn();

function renderPage(user = mockUser) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false, refreshUser: mockRefreshUser }}>
        <ProfilePage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ProfilePage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    mockRefreshUser.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading your profile/i)).toBeInTheDocument();
  });

  it('renders Profile heading after load', async () => {
    mockRefreshUser.mockResolvedValue(mockUser);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Profile')).toBeInTheDocument();
    });
  });

  it('renders user fullName', async () => {
    mockRefreshUser.mockResolvedValue(mockUser);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Jane Teacher').length).toBeGreaterThan(0);
    });
  });

  it('renders user email', async () => {
    mockRefreshUser.mockResolvedValue(mockUser);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('jane@school.com').length).toBeGreaterThan(0);
    });
  });

  it('renders role badge', async () => {
    mockRefreshUser.mockResolvedValue(mockUser);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('TEACHER').length).toBeGreaterThan(0);
    });
  });

  it('renders Change password link', async () => {
    mockRefreshUser.mockResolvedValue(mockUser);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /change password/i })).toBeInTheDocument();
    });
  });

  it('shows error notice when refreshUser fails', async () => {
    mockRefreshUser.mockRejectedValue({ response: { data: { message: 'Session expired' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Session expired')).toBeInTheDocument();
    });
  });
});
