import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import IEPPlanEditPage from '../../../pages/iepPlan/IEPPlanEditPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));
vi.mock('../../../pages/iepPlan/IEPPlanForm.jsx', () => ({
  default: ({ onSubmit }) => (
    <form onSubmit={onSubmit}>
      <button type="submit">Save changes</button>
    </form>
  ),
}));
vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  fetchActivities: vi.fn(),
}));
vi.mock('../../../pages/iepStudentActivity/studentActivityShared.js', () => ({
  assignActivity: vi.fn(),
  deleteAssignmentPermanent: vi.fn(),
  updateAssignment: vi.fn(),
}));
vi.mock('../../../pages/iepPlan/iepPlanFormHelpers.js', () => ({
  buildGoalActivityAssignments: vi.fn(() => []),
  buildPlanPayload: vi.fn(() => ({})),
  createInitialForm: vi.fn(() => ({ planTitle: '', goals: [], priorityAreas: [] })),
  formFromPlan: vi.fn(() => ({ planTitle: 'Test Plan', goals: [], priorityAreas: [] })),
  validateGoalActivityAssignments: vi.fn(() => null),
  validatePlanForm: vi.fn(() => null),
}));

import api from '../../../lib/api.js';
import { fetchActivities } from '../../../pages/iepActivity/activityShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };

const mockPlan = {
  _id: 'plan1',
  planTitle: 'Reading Support Plan',
  planStatus: 'ACTIVE',
  goals: [],
  priorityAreas: [],
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/iep-plans/plan1/edit']}>
      <AuthContext.Provider value={{ user: teacherUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/iep-plans/:id/edit" element={<IEPPlanEditPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('IEPPlanEditPage', () => {
  beforeEach(() => vi.clearAllMocks());

  function mockApiGet() {
    api.get.mockImplementation((url) => {
      if (url.includes('/students')) return Promise.resolve({ data: [] });
      if (url.includes('/student-activities')) return Promise.resolve({ data: { data: [] } });
      return Promise.resolve({ data: { data: mockPlan } });
    });
  }

  it('renders Edit IEP plan heading after load', async () => {
    mockApiGet();
    fetchActivities.mockResolvedValue({ items: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Edit IEP plan').length).toBeGreaterThan(0);
    });
  });

  it('renders Back to plan link', async () => {
    mockApiGet();
    fetchActivities.mockResolvedValue({ items: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to plan/i })).toBeInTheDocument();
    });
  });

  it('shows error notice when load fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Plan not found' } } });
    fetchActivities.mockRejectedValue(new Error('fail'));
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText(/plan not found/i)).toBeInTheDocument();
    });
  });
});
