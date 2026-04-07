import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../context/authContext.js';
import UserDetailsPage from '../../pages/UserDetailsPage.jsx';

vi.mock('../../lib/api.js', () => ({
  default: { get: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
import api from '../../lib/api.js';

const adminUser = { id: 'a1', _id: 'a1', role: 'ADMIN', fullName: 'Admin' };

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

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/users/u1']}>
      <AuthContext.Provider value={{ user: adminUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/users/:id" element={<UserDetailsPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('UserDetailsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading user details/i)).toBeInTheDocument();
  });

  it('renders user details heading after load', async () => {
    api.get.mockResolvedValue({ data: mockUser });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('User details')).toBeInTheDocument();
    });
  });

  it('renders user fullName', async () => {
    api.get.mockResolvedValue({ data: mockUser });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Jane Teacher').length).toBeGreaterThan(0);
    });
  });

  it('renders user email', async () => {
    api.get.mockResolvedValue({ data: mockUser });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('jane@school.com').length).toBeGreaterThan(0);
    });
  });

  it('renders role badge', async () => {
    api.get.mockResolvedValue({ data: mockUser });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('TEACHER').length).toBeGreaterThan(0);
    });
  });

  it('renders Edit user button', async () => {
    api.get.mockResolvedValue({ data: mockUser });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /edit user/i })).toBeInTheDocument();
    });
  });

  it('renders Back to users link', async () => {
    api.get.mockResolvedValue({ data: mockUser });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to users/i })).toBeInTheDocument();
    });
  });

  it('shows User not found when API returns no data', async () => {
    api.get.mockResolvedValue({ data: null });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('User not found')).toBeInTheDocument();
    });
  });

  it('shows error notice when API fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Not authorized' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText(/not authorized/i)).toBeInTheDocument();
    });
  });
});
