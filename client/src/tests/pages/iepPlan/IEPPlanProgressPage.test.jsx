import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import IEPPlanProgressPage from '../../../pages/iepPlan/IEPPlanProgressPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));
vi.mock('../../../pages/iepStudentActivity/studentActivityShared.js', () => ({
  canTickDone: vi.fn(() => false),
}));
vi.mock('../../../pages/iepPlan/IEPProgressPanel.jsx', () => ({
  default: () => <div>Progress panel</div>,
}));
vi.mock('../../../pages/iepPlan/iepProgressShared.js', () => ({
  downloadIEPProgressReport: vi.fn(),
  fetchIEPProgressSummary: vi.fn(),
}));

import api from '../../../lib/api.js';
import { fetchIEPProgressSummary } from '../../../pages/iepPlan/iepProgressShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser  = { id: 'p1', _id: 'p1', role: 'PARENT',  fullName: 'Parent' };

const mockPlan = {
  _id: 'plan1',
  planTitle: 'Reading Support Plan',
  planStatus: 'ACTIVE',
  goals: [],
  priorityAreas: [],
};

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter initialEntries={['/iep-plans/plan1/progress']}>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/iep-plans/:id/progress" element={<IEPPlanProgressPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('IEPPlanProgressPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading progress notice initially', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    fetchIEPProgressSummary.mockResolvedValue(null);
    renderPage();
    expect(screen.getByText(/loading progress view/i)).toBeInTheDocument();
  });

  function mockApiGet() {
    api.get.mockImplementation((url) => {
      if (url.includes('/student-activities')) return Promise.resolve({ data: { data: [] } });
      return Promise.resolve({ data: { data: mockPlan } });
    });
  }

  it('renders plan title after load', async () => {
    mockApiGet();
    fetchIEPProgressSummary.mockResolvedValue({ goals: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Reading Support Plan').length).toBeGreaterThan(0);
    });
  });

  it('shows View IEP link', async () => {
    mockApiGet();
    fetchIEPProgressSummary.mockResolvedValue({ goals: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /view iep/i })).toBeInTheDocument();
    });
  });

  it('shows Back to plans link', async () => {
    mockApiGet();
    fetchIEPProgressSummary.mockResolvedValue({ goals: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to plans/i })).toBeInTheDocument();
    });
  });

  it('shows error when plan unavailable', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Plan unavailable' } } });
    fetchIEPProgressSummary.mockResolvedValue(null);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText(/plan unavailable/i)).toBeInTheDocument();
    });
  });
});
