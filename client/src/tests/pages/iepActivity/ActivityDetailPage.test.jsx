import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import ActivityDetailPage from '../../../pages/iepActivity/ActivityDetailPage.jsx';

vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  deleteActivityPermanent: vi.fn(),
  fetchActivity: vi.fn(),
  getActivityTypeChipClass: vi.fn(() => 'chip-class'),
  getActivityTypeTone: vi.fn(() => 'slate'),
  summarizeResource: vi.fn(() => 'Resource'),
  titleize: vi.fn((s) => s),
}));
import { fetchActivity } from '../../../pages/iepActivity/activityShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const adminUser = { id: 'a1', _id: 'a1', role: 'ADMIN', fullName: 'Admin' };

const mockActivity = {
  _id: 'act1',
  title: 'Reading Comprehension',
  description: 'Read and answer questions',
  type: 'READING',
  createdAt: '2024-01-01',
  createdByTeacherId: 't1',
  requirements: [],
  quizQuestions: [],
  resourceFiles: [],
  resourceLinks: [],
};

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter initialEntries={['/activities/act1']}>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/activities/:id" element={<ActivityDetailPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ActivityDetailPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    fetchActivity.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading activity details/i)).toBeInTheDocument();
  });

  it('renders activity title after load', async () => {
    fetchActivity.mockResolvedValue(mockActivity);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Reading Comprehension')).toBeInTheDocument();
    });
  });

  it('renders activity type', async () => {
    fetchActivity.mockResolvedValue(mockActivity);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('READING')).toBeInTheDocument();
    });
  });

  it('shows Activity not found when activity is null', async () => {
    fetchActivity.mockRejectedValue({ response: { data: { message: 'Not found' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Activity not found')).toBeInTheDocument();
    });
  });

  it('shows Back to library link for teacher who created it', async () => {
    fetchActivity.mockResolvedValue(mockActivity);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to library/i })).toBeInTheDocument();
    });
  });

  it('shows Delete permanently button for teacher who created it', async () => {
    fetchActivity.mockResolvedValue(mockActivity);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /delete permanently/i })).toBeInTheDocument();
    });
  });

  it('disables delete when the activity is linked to assignments', async () => {
    fetchActivity.mockResolvedValue({ ...mockActivity, hasLinkedAssignments: true });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cannot delete/i })).toBeDisabled();
    });
  });

  it('shows Open assignment audit action for admin', async () => {
    fetchActivity.mockResolvedValue(mockActivity);
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /open assignment audit/i })).toBeInTheDocument();
    });
  });
});
