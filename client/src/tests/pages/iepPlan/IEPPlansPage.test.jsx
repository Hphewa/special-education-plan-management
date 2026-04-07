import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import IEPPlansPage from '../../../pages/iepPlan/IEPPlansPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));
import api from '../../../lib/api.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Jane Teacher' };
const adminUser  = { id: 'a1', _id: 'a1', role: 'ADMIN',   fullName: 'Admin' };
const parentUser = { id: 'p1', _id: 'p1', role: 'PARENT',  fullName: 'Parent' };

const mockPlans = [
  { _id: 'plan1', planTitle: 'Reading Support Plan', planStatus: 'ACTIVE', studentName: 'Alice', academicYear: '2024', goals: [], priorityAreas: [], isActive: true },
  { _id: 'plan2', planTitle: 'Math Intervention',    planStatus: 'DRAFT',  studentName: 'Bob',   academicYear: '2024', goals: [], priorityAreas: [], isActive: true },
];

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <IEPPlansPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('IEPPlansPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the IEP plans heading', async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(); });
    expect(screen.getByText('IEP plans')).toBeInTheDocument();
  });

  it('renders Create IEP plan link for teacher', async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(); });
    expect(screen.getByRole('link', { name: /create iep plan/i })).toBeInTheDocument();
  });

  it('shows loading state while fetching', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading plans/i)).toBeInTheDocument();
  });

  it('renders plans from API', async () => {
    api.get.mockResolvedValue({ data: { data: mockPlans } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Reading Support Plan')).toBeInTheDocument();
      expect(screen.getByText('Math Intervention')).toBeInTheDocument();
    });
  });

  it('shows empty state when no plans exist', async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('No plans yet')).toBeInTheDocument();
    });
  });

  it('shows Activate draft button for DRAFT plans', async () => {
    api.get.mockResolvedValue({ data: { data: mockPlans } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /activate draft/i })).toBeInTheDocument();
    });
  });

  it('shows error notice when API fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Failed to load plans' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Failed to load plans')).toBeInTheDocument();
    });
  });
});

describe('IEPPlansPage — Admin', () => {
  beforeEach(() => vi.clearAllMocks());

  it('does NOT render Create IEP plan link for admin', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/iep-plans')) return Promise.resolve({ data: { data: [] } });
      if (url.includes('/students'))  return Promise.resolve({ data: [] });
      return Promise.resolve({ data: { data: [] } });
    });
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /create iep plan/i })).not.toBeInTheDocument();
    });
  });

  it('shows search filter input for admin', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/iep-plans')) return Promise.resolve({ data: { data: [] } });
      if (url.includes('/students'))  return Promise.resolve({ data: [] });
      return Promise.resolve({ data: { data: [] } });
    });
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search by title/i)).toBeInTheDocument();
    });
  });
});

describe('IEPPlansPage — Parent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('does NOT render Create IEP plan link for parent', async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(parentUser); });
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /create iep plan/i })).not.toBeInTheDocument();
    });
  });
});
