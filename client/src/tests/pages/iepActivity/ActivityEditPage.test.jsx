import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import ActivityEditPage from '../../../pages/iepActivity/ActivityEditPage.jsx';

vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  fetchActivity: vi.fn(),
  formFromActivity: vi.fn(() => ({ title: '', description: '', type: 'READING', requirements: [], quizQuestions: [] })),
  buildActivityPayload: vi.fn(() => ({})),
  updateActivity: vi.fn(),
  deleteActivityPermanent: vi.fn(),
  deleteActivityQuizMedia: vi.fn(),
  deleteActivityResource: vi.fn(),
  deactivateActivity: vi.fn(),
  replaceActivityResourceFile: vi.fn(),
  summarizeResource: vi.fn(() => 'Resource'),
  titleize: vi.fn((s) => s),
  uploadActivityQuizMedia: vi.fn(),
  uploadActivityResourceFile: vi.fn(),
  updateActivityResource: vi.fn(),
  getActivityTypeTone: vi.fn(() => 'slate'),
  ACTIVITY_TYPES: ['READING', 'QUIZ'],
}));
vi.mock('../../../pages/iepActivity/ActivityForm.jsx', () => ({
  default: () => <div>Activity form</div>,
}));

import { fetchActivity } from '../../../pages/iepActivity/activityShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };

const mockActivity = {
  _id: 'act1',
  title: 'Reading Comprehension',
  description: 'Read and answer',
  type: 'READING',
  createdByTeacherId: 't1',
  requirements: [],
  quizQuestions: [],
  resourceFiles: [],
  resourceLinks: [],
};

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter initialEntries={['/activities/act1/edit']}>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/activities/:id/edit" element={<ActivityEditPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ActivityEditPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    fetchActivity.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading activity/i)).toBeInTheDocument();
  });

  it('renders Edit activity heading after load (owner)', async () => {
    fetchActivity.mockResolvedValue(mockActivity);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText(/edit/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/reading comprehension/i).length).toBeGreaterThan(0);
    });
  });

  it('shows read-only notice for non-owner', async () => {
    const otherTeacher = { id: 't2', _id: 't2', role: 'TEACHER', fullName: 'Other' };
    fetchActivity.mockResolvedValue({ ...mockActivity, createdByTeacherId: 't1' });
    await act(async () => { renderPage(otherTeacher); });
    await waitFor(() => {
      expect(screen.getByText(/you can only edit your own activities/i)).toBeInTheDocument();
    });
  });
});
