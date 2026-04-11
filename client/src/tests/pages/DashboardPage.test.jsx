import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/authContext.js';
import DashboardPage from '../../pages/DashboardPage.jsx';

vi.mock('../../lib/api.js', () => ({
  default: { get: vi.fn() },
}));
import api from '../../lib/api.js';

function renderDashboard(user) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <DashboardPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

const adminUser = { id: 'a1', _id: 'a1', role: 'ADMIN', fullName: 'Admin' };
const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser = { id: 'p1', _id: 'p1', role: 'PARENT', fullName: 'Parent' };

describe('DashboardPage — Admin', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows Admin Dashboard heading', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/users')) return Promise.resolve({ data: { items: [] } });
      if (url.includes('/students')) return Promise.resolve({ data: [] });
      if (url.includes('/meetings')) return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });
    await act(async () => { renderDashboard(adminUser); });
    await waitFor(() => {
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
    });
  });

  it('shows Users stat card', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/users')) return Promise.resolve({ data: { items: [adminUser] } });
      if (url.includes('/students')) return Promise.resolve({ data: [] });
      if (url.includes('/meetings')) return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });
    await act(async () => { renderDashboard(adminUser); });
    await waitFor(() => {
      expect(screen.getByText('Users')).toBeInTheDocument();
    });
  });

  it('shows error state when API fails', async () => {
    api.get.mockRejectedValue({ message: 'Network error' });
    await act(async () => { renderDashboard(adminUser); });
    await waitFor(() => {
      expect(screen.getByText('Dashboard unavailable')).toBeInTheDocument();
    });
  });
});

describe('DashboardPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows Teacher Dashboard heading', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/students/my/teacher')) return Promise.resolve({ data: [] });
      if (url.includes('/iep-plans')) return Promise.resolve({ data: { data: [] } });
      if (url.includes('/activities')) return Promise.resolve({ data: { data: { items: [] } } });
      if (url.includes('/meetings')) return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });
    await act(async () => { renderDashboard(teacherUser); });
    await waitFor(() => {
      expect(screen.getByText('Teacher Dashboard')).toBeInTheDocument();
    });
  });

  it('shows Students stat card', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/students/my/teacher')) return Promise.resolve({ data: [{ _id: 's1', fullName: 'Student A' }] });
      if (url.includes('/iep-plans')) return Promise.resolve({ data: { data: [] } });
      if (url.includes('/activities')) return Promise.resolve({ data: { data: { items: [] } } });
      if (url.includes('/meetings')) return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });
    await act(async () => { renderDashboard(teacherUser); });
    await waitFor(() => {
      expect(screen.getByText('Students')).toBeInTheDocument();
    });
  });
});

describe('DashboardPage — Parent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows Parent Dashboard heading', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/students/my/parent')) return Promise.resolve({ data: [] });
      if (url.includes('/student-activities/parent')) return Promise.resolve({ data: { data: { items: [] } } });
      if (url.includes('/meetings/my/parent')) return Promise.resolve({ data: {} });
      return Promise.resolve({ data: [] });
    });
    await act(async () => { renderDashboard(parentUser); });
    await waitFor(() => {
      expect(screen.getByText('Parent Dashboard')).toBeInTheDocument();
    });
  });

  it('shows Children stat card', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/students/my/parent')) return Promise.resolve({ data: [] });
      if (url.includes('/student-activities/parent')) return Promise.resolve({ data: { data: { items: [] } } });
      if (url.includes('/meetings/my/parent')) return Promise.resolve({ data: {} });
      return Promise.resolve({ data: [] });
    });
    await act(async () => { renderDashboard(parentUser); });
    await waitFor(() => {
      expect(screen.getByText('Children')).toBeInTheDocument();
    });
  });
});
