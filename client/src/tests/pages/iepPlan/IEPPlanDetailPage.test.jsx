import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import IEPPlanDetailPage from '../../../pages/iepPlan/IEPPlanDetailPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));
import api from '../../../lib/api.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser  = { id: 'p1', _id: 'p1', role: 'PARENT',  fullName: 'Parent' };

const mockPlan = {
  _id: 'plan1',
  planTitle: 'Reading Support Plan',
  planStatus: 'ACTIVE',
  studentName: 'Alice Smith',
  academicYear: '2024',
  strengths: ['Good memory'],
  challenges: ['Reading speed'],
  goals: [],
  priorityAreas: [],
};

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter initialEntries={['/iep-plans/plan1']}>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/iep-plans/:id" element={<IEPPlanDetailPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('IEPPlanDetailPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading plan/i)).toBeInTheDocument();
  });

  it('renders plan title after load', async () => {
    api.get.mockResolvedValue({ data: { data: mockPlan } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Reading Support Plan').length).toBeGreaterThan(0);
    });
  });

  it('renders student name', async () => {
    api.get.mockResolvedValue({ data: { data: mockPlan } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    });
  });

  it('shows Back to plans link', async () => {
    api.get.mockResolvedValue({ data: { data: mockPlan } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to plans/i })).toBeInTheDocument();
    });
  });

  it('shows error when plan unavailable', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Plan not found' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText(/plan not found/i)).toBeInTheDocument();
    });
  });
});

describe('IEPPlanDetailPage — Parent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders plan for parent role', async () => {
    api.get.mockResolvedValue({ data: { data: mockPlan } });
    await act(async () => { renderPage(parentUser); });
    await waitFor(() => {
      expect(screen.getAllByText('Reading Support Plan').length).toBeGreaterThan(0);
    });
  });
});
