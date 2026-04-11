import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/authContext.js';
import UsersPage from '../../pages/UsersPage.jsx';

vi.mock('../../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
import api from '../../lib/api.js';

const adminUser = { id: 'a1', _id: 'a1', role: 'ADMIN', fullName: 'Admin' };

const mockUsers = [
  { id: 'u1', _id: 'u1', fullName: 'Jane Teacher', email: 'jane@school.com', role: 'TEACHER', isActive: true },
  { id: 'u2', _id: 'u2', fullName: 'John Parent', email: 'john@school.com', role: 'PARENT', isActive: true },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: adminUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <UsersPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('UsersPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the Users heading', async () => {
    api.get.mockResolvedValue({ data: { items: [], total: 0, page: 1, totalPages: 1 } });
    await act(async () => { renderPage(); });
    expect(screen.getByText('Users')).toBeInTheDocument();
  });

  it('renders Create user button', async () => {
    api.get.mockResolvedValue({ data: { items: [], total: 0, page: 1, totalPages: 1 } });
    await act(async () => { renderPage(); });
    expect(screen.getAllByRole('button', { name: /create user/i }).length).toBeGreaterThan(0);
  });

  it('shows loading state initially', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading users/i)).toBeInTheDocument();
  });

  it('renders user names from API response', async () => {
    api.get.mockResolvedValue({ data: { items: mockUsers, total: 2, page: 1, totalPages: 1 } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      // getAllByText because the name may appear in table + any dialog context
      expect(screen.getAllByText('Jane Teacher').length).toBeGreaterThan(0);
      expect(screen.getAllByText('John Parent').length).toBeGreaterThan(0);
    });
  });

  it('shows empty state when no users found', async () => {
    api.get.mockResolvedValue({ data: { items: [], total: 0, page: 1, totalPages: 1 } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('No users found')).toBeInTheDocument();
    });
  });

  it('shows error notice when API fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Unauthorized' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Unauthorized')).toBeInTheDocument();
    });
  });

  it('shows Total users stat card', async () => {
    api.get.mockResolvedValue({ data: { items: mockUsers, total: 2, page: 1, totalPages: 1 } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Total users')).toBeInTheDocument();
    });
  });
});
