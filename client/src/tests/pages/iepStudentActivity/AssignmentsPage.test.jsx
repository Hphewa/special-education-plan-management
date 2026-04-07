import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import AssignmentsPage from '../../../pages/iepStudentActivity/AssignmentsPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn() },
}));
vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  fetchActivities: vi.fn(),
  getActivityTypeTone: vi.fn(() => 'slate'),
  titleize: vi.fn((s) => s),
  ACTIVITY_TYPES: [],
}));
vi.mock('../../../pages/iepStudentActivity/studentActivityShared.js', () => ({
  ACTIVITY_MODES: ['SCHOOL', 'HOMEWORK'],
  ACTIVITY_STATUSES: ['ASSIGNED', 'SUBMITTED', 'COMPLETED', 'OVERDUE'],
  assignActivity: vi.fn(),
  canSubmitQuiz: vi.fn(() => false),
  canSubmitWork: vi.fn(() => false),
  canTickDone: vi.fn(() => false),
  createAssignForm: vi.fn(() => ({ iepId: '', studentId: '', activityId: '', goalId: '', dueDate: '', activityMode: 'HOMEWORK' })),
  deleteAssignmentPermanent: vi.fn(),
  fetchAdminAssignments: vi.fn(),
  fetchParentAssignments: vi.fn(),
  fetchTeacherAssignments: vi.fn(),
  formatDateInput: vi.fn((d) => d || ''),
  getStatusTone: vi.fn(() => 'slate'),
  tickDone: vi.fn(),
  titleize: vi.fn((s) => s),
  unassignActivity: vi.fn(),
  updateAssignment: vi.fn(),
  validateAssignmentForm: vi.fn(() => null),
}));

import api from '../../../lib/api.js';
import { fetchActivities } from '../../../pages/iepActivity/activityShared.js';
import { fetchTeacherAssignments, fetchParentAssignments, fetchAdminAssignments } from '../../../pages/iepStudentActivity/studentActivityShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser = { id: 'p1', _id: 'p1', role: 'PARENT', fullName: 'Parent' };
const adminUser = { id: 'a1', _id: 'a1', role: 'ADMIN', fullName: 'Admin' };

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <AssignmentsPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('AssignmentsPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    fetchTeacherAssignments.mockImplementation(() => new Promise(() => {}));
    fetchActivities.mockResolvedValue({ items: [] });
    api.get.mockResolvedValue({ data: { data: [] } });
    renderPage();
    expect(screen.getByText(/loading assignments/i)).toBeInTheDocument();
  });

  it('renders Assigned activities heading for teacher', async () => {
    fetchTeacherAssignments.mockResolvedValue([]);
    fetchActivities.mockResolvedValue({ items: [] });
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Assigned activities')).toBeInTheDocument();
    });
  });

  it('shows empty state when no assignments', async () => {
    fetchTeacherAssignments.mockResolvedValue([]);
    fetchActivities.mockResolvedValue({ items: [] });
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('No assignments found')).toBeInTheDocument();
    });
  });

  it('shows error notice when fetch fails', async () => {
    fetchTeacherAssignments.mockRejectedValue({ response: { data: { message: 'Load failed' } } });
    fetchActivities.mockResolvedValue({ items: [] });
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Load failed')).toBeInTheDocument();
    });
  });
});

describe('AssignmentsPage — Parent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Home assignments heading for parent', async () => {
    fetchParentAssignments.mockResolvedValue({ items: [] });
    await act(async () => { renderPage(parentUser); });
    await waitFor(() => {
      expect(screen.getByText('Home assignments')).toBeInTheDocument();
    });
  });
});

describe('AssignmentsPage — Admin', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Assignment audit heading for admin', async () => {
    fetchAdminAssignments.mockResolvedValue({ items: [] });
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.getByText('Assignment audit')).toBeInTheDocument();
    });
  });
});
