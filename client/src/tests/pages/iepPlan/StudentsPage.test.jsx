import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import StudentsPage from '../../../pages/iepStudent/StudentsPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
import api from '../../../lib/api.js';

const adminUser   = { id: 'a1', _id: 'a1', role: 'ADMIN',   fullName: 'Admin' };
const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser  = { id: 'p1', _id: 'p1', role: 'PARENT',  fullName: 'Parent' };

const mockStudents = [
  { _id: 's1', id: 's1', fullName: 'Alice Smith', studentCode: 'STU001', enrolmentStatus: 'ACTIVE',   paymentStatus: 'PAID' },
  { _id: 's2', id: 's2', fullName: 'Bob Jones',   studentCode: 'STU002', enrolmentStatus: 'INACTIVE', paymentStatus: 'PENDING_APPROVAL' },
];

function renderPage(user = adminUser) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <StudentsPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('StudentsPage — Admin', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders admin page title', async () => {
    api.get.mockResolvedValue({ data: { items: [] } });
    await act(async () => { renderPage(); });
    expect(screen.getByText('Student profile and enrolment management')).toBeInTheDocument();
  });

  it('shows Create student profile button for admin', async () => {
    api.get.mockResolvedValue({ data: { items: [] } });
    await act(async () => { renderPage(); });
    expect(screen.getAllByRole('button', { name: /create student profile/i }).length).toBeGreaterThan(0);
  });

  it('shows loading state while fetching', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading student profiles/i)).toBeInTheDocument();
  });

  it('renders student names from API', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/users'))    return Promise.resolve({ data: { items: [] } });
      if (url.includes('/students')) return Promise.resolve({ data: mockStudents });
      return Promise.resolve({ data: [] });
    });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Alice Smith').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Bob Jones').length).toBeGreaterThan(0);
    });
  });

  it('shows empty state when no students found', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('No student profiles found')).toBeInTheDocument();
    });
  });

  it('shows error when API fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Failed to load students' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Failed to load students')).toBeInTheDocument();
    });
  });

  it('shows stat cards', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Active enrolment')).toBeInTheDocument();
      expect(screen.getByText('Pending review')).toBeInTheDocument();
    });
  });
});

describe('StudentsPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders teacher page title', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(teacherUser); });
    expect(screen.getByText('Assigned students')).toBeInTheDocument();
  });

  it('does NOT show Create student profile button for teacher', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(teacherUser); });
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /create student profile/i })).not.toBeInTheDocument();
    });
  });
});

describe('StudentsPage — Parent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders parent page title', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(parentUser); });
    expect(screen.getByText('Linked children')).toBeInTheDocument();
  });

  it('links parent payment actions to the selected child payment view', async () => {
    api.get.mockResolvedValue({ data: mockStudents });
    await act(async () => { renderPage(parentUser); });

    await waitFor(() => {
      const paymentLinks = screen.getAllByRole('link', { name: /payments/i });
      expect(paymentLinks.some((link) => link.getAttribute('href') === '/payments?studentId=s1')).toBe(true);
      expect(paymentLinks.some((link) => link.getAttribute('href') === '/payments?studentId=s2')).toBe(true);
    });
  });
});
