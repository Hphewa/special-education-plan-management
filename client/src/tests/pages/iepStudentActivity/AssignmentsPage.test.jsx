import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import AssignmentsPage from '../../../pages/iepStudentActivity/AssignmentsPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn() },
}));
vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  fetchActivities: vi.fn(),
  getActivityTypeChipClass: vi.fn(() => 'chip-class'),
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

  it('shows student name from the related IEP plan instead of the raw student id', async () => {
    fetchTeacherAssignments.mockResolvedValue([
      {
        _id: 'assignment-1',
        iepId: 'plan-1',
        studentId: '69cf273958345f18fe0b67a5',
        status: 'ASSIGNED',
        activityMode: 'HOMEWORK',
        dueDate: '2026-04-18T00:00:00.000Z',
        activityId: {
          title: 'Colors and Shapes Quiz',
          type: 'QUIZ',
          requirements: [],
        },
      },
    ]);
    fetchActivities.mockResolvedValue({ items: [] });
    api.get.mockResolvedValue({
      data: {
        data: [
          {
            _id: 'plan-1',
            studentId: '69cf273958345f18fe0b67a5',
            studentName: 'Dayani Perera',
            planTitle: 'Reading Support Plan',
            goals: [],
          },
        ],
      },
    });

    await act(async () => { renderPage(); });

    await waitFor(() => {
      expect(screen.getByText(/Dayani Perera \| Due/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/69cf273958345f18fe0b67a5 \| Due/i)).not.toBeInTheDocument();
  });

  it('filters IEP plan options by the selected student', async () => {
    fetchAdminAssignments.mockResolvedValue({ items: [] });
    api.get.mockResolvedValue({
      data: {
        data: [
          {
            _id: 'plan-1',
            studentId: 'student-1',
            studentName: 'Alice',
            planTitle: 'Reading Support Plan',
            goals: [],
          },
          {
            _id: 'plan-2',
            studentId: 'student-2',
            studentName: 'Bob',
            planTitle: 'Math Intervention Plan',
            goals: [],
          },
        ],
      },
    });

    await act(async () => { renderPage(adminUser); });

    const [studentSelect, , iepPlanSelect] = screen.getAllByRole('combobox');
    fireEvent.change(studentSelect, { target: { value: 'student-1' } });

    expect(screen.getByRole('option', { name: 'Reading Support Plan' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Math Intervention Plan' })).not.toBeInTheDocument();
    expect(iepPlanSelect).toHaveValue('ALL');
  });

  it('enables delete only for assignments still in assigned status', async () => {
    fetchTeacherAssignments.mockResolvedValue([
      {
        _id: 'assignment-1',
        iepId: 'plan-1',
        studentId: 'student-1',
        status: 'ASSIGNED',
        activityMode: 'HOMEWORK',
        dueDate: '2026-04-18T00:00:00.000Z',
        activityId: { title: 'Activity One', type: 'QUIZ', requirements: [] },
      },
      {
        _id: 'assignment-2',
        iepId: 'plan-1',
        studentId: 'student-1',
        status: 'COMPLETED',
        activityMode: 'HOMEWORK',
        dueDate: '2026-04-19T00:00:00.000Z',
        activityId: { title: 'Activity Two', type: 'QUIZ', requirements: [] },
      },
    ]);
    fetchActivities.mockResolvedValue({ items: [] });
    api.get.mockResolvedValue({
      data: {
        data: [
          {
            _id: 'plan-1',
            studentId: 'student-1',
            studentName: 'Alice',
            planTitle: 'Reading Support Plan',
            goals: [],
          },
        ],
      },
    });

    await act(async () => { renderPage(); });

    await waitFor(() => {
      expect(screen.getByText('Activity One')).toBeInTheDocument();
      expect(screen.getByText('Activity Two')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    expect(deleteButtons[0]).toBeEnabled();
    expect(deleteButtons[1]).toBeDisabled();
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
    api.get.mockResolvedValue({ data: { data: [] } });
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.getByText('Assignment audit')).toBeInTheDocument();
    });
  });
});
