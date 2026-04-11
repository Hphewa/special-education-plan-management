import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import IEPPlanCreatePage from '../../../pages/iepPlan/IEPPlanCreatePage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
vi.mock('../../../pages/iepPlan/IEPPlanForm.jsx', () => ({
  default: ({ onSubmit }) => (
    <form onSubmit={onSubmit}>
      <button type="submit">Create IEP plan</button>
    </form>
  ),
}));
vi.mock('../../../pages/iepPlan/iepPlanFormHelpers.js', () => ({
  buildGoalActivityAssignments: vi.fn(() => []),
  buildPlanPayload: vi.fn(() => ({})),
  createInitialForm: vi.fn(() => ({ planTitle: '', goals: [], priorityAreas: [] })),
  validateGoalActivityAssignments: vi.fn(() => null),
  validatePlanForm: vi.fn(() => null),
}));

import api from '../../../lib/api.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: teacherUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <IEPPlanCreatePage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('IEPPlanCreatePage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Create IEP plan heading', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Create IEP plan').length).toBeGreaterThan(0);
    });
  });

  it('renders Back to plans link', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to plans/i })).toBeInTheDocument();
    });
  });

  it('shows error notice when student loading fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Failed to load students' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Failed to load students')).toBeInTheDocument();
    });
  });
});
