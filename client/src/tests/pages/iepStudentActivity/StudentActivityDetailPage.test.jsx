import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import StudentActivityDetailPage from '../../../pages/iepStudentActivity/StudentActivityDetailPage.jsx';

vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  getActivityTypeTone: vi.fn(() => 'slate'),
}));
vi.mock('../../../pages/iepStudentActivity/studentActivityShared.js', () => ({
  canSubmitQuiz: vi.fn(() => false),
  canSubmitWork: vi.fn(() => false),
  canTeacherReview: vi.fn(() => false),
  canTickDone: vi.fn(() => false),
  deleteAssignmentPermanent: vi.fn(),
  deleteAllSubmissions: vi.fn(),
  deleteSubmission: vi.fn(),
  fetchStudentActivity: vi.fn(),
  getStatusTone: vi.fn(() => 'slate'),
  getUploadRequirements: vi.fn(() => []),
  markComplete: vi.fn(),
  saveFeedback: vi.fn(),
  submitQuizAttempt: vi.fn(),
  submitWork: vi.fn(),
  tickDone: vi.fn(),
  titleize: vi.fn((s) => s),
  updateSubmissionNote: vi.fn(),
}));

import { fetchStudentActivity } from '../../../pages/iepStudentActivity/studentActivityShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser  = { id: 'p1', _id: 'p1', role: 'PARENT',  fullName: 'Parent' };

const mockItem = {
  _id: 'sa1',
  activityId: {
    _id: 'act1',
    title: 'Reading Exercise',
    type: 'READING',
    requirements: [],
    quizQuestions: [],
    resourceFiles: [],
    resourceLinks: [],
  },
  activityMode: 'HOMEWORK',
  status: 'ASSIGNED',
  dueDate: '2024-06-01',
  studentId: { _id: 's1', fullName: 'Alice' },
  iepId: 'plan1',
  goalId: 'goal1',
  submissions: [],
};

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter initialEntries={['/assignments/sa1']}>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/assignments/:id" element={<StudentActivityDetailPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('StudentActivityDetailPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    fetchStudentActivity.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading assigned activity/i)).toBeInTheDocument();
  });

  it('renders activity title after load', async () => {
    fetchStudentActivity.mockResolvedValue(mockItem);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Reading Exercise')).toBeInTheDocument();
    });
  });

  it('renders Back to assignments link', async () => {
    fetchStudentActivity.mockResolvedValue(mockItem);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to assignments/i })).toBeInTheDocument();
    });
  });

  it('shows Assignment not found when load fails', async () => {
    fetchStudentActivity.mockRejectedValue({ response: { data: { message: 'Not found' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Assignment not found')).toBeInTheDocument();
    });
  });

  it('renders for parent role', async () => {
    fetchStudentActivity.mockResolvedValue(mockItem);
    await act(async () => { renderPage(parentUser); });
    await waitFor(() => {
      expect(screen.getByText('Reading Exercise')).toBeInTheDocument();
    });
  });
});
