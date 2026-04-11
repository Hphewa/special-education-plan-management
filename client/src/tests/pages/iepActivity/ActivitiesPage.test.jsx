import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import ActivitiesPage from '../../../pages/iepActivity/ActivitiesPage.jsx';

vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  fetchActivities: vi.fn(),
  ACTIVITY_TYPES: ['READING', 'LISTENING', 'DRAWING', 'SPEAKING', 'QUIZ', 'PRACTICE', 'OTHER'],
  getActivityTypeChipClass: vi.fn(() => 'chip-class'),
  getUploadNeedChipClass: vi.fn(() => 'upload-chip-class'),
  titleize: vi.fn((str) => str.charAt(0) + str.slice(1).toLowerCase()),
}));
import { fetchActivities } from '../../../pages/iepActivity/activityShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const adminUser   = { id: 'a1', _id: 'a1', role: 'ADMIN',   fullName: 'Admin' };

const mockActivities = [
  { _id: 'act1', title: 'Reading Comprehension', description: 'Read and answer', type: 'READING', createdAt: '2024-01-01', createdByTeacherId: { _id: 'teacher-1', fullName: 'Jane Teacher' }, requirements: [] },
  { _id: 'act2', title: 'Math Quiz',             description: 'Quiz on addition', type: 'QUIZ',    createdAt: '2024-01-02', createdByTeacherId: { _id: 'teacher-1', fullName: 'Jane Teacher' }, requirements: [] },
];

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <ActivitiesPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ActivitiesPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Activity library heading', async () => {
    fetchActivities.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    expect(screen.getByText('Activity library')).toBeInTheDocument();
  });

  it('renders Create activity link for teacher', async () => {
    fetchActivities.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    expect(screen.getByRole('link', { name: /create activity/i })).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    fetchActivities.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading activity library/i)).toBeInTheDocument();
  });

  it('renders activity titles from API', async () => {
    fetchActivities.mockResolvedValue({ items: mockActivities, total: 2, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Reading Comprehension')).toBeInTheDocument();
      expect(screen.getByText('Math Quiz')).toBeInTheDocument();
    });
  });

  it('shows empty state when no activities found', async () => {
    fetchActivities.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('No activities found')).toBeInTheDocument();
    });
  });

  it('shows Library items stat card', async () => {
    fetchActivities.mockResolvedValue({ items: mockActivities, total: 2, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Library items')).toBeInTheDocument();
    });
  });

  it('shows Quiz activities stat card', async () => {
    fetchActivities.mockResolvedValue({ items: mockActivities, total: 2, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Quiz activities')).toBeInTheDocument();
    });
  });

  it('shows error notice when API fails', async () => {
    fetchActivities.mockRejectedValue({ response: { data: { message: 'Failed to load activities' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Failed to load activities')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    fetchActivities.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    expect(screen.getByPlaceholderText(/search by activity title/i)).toBeInTheDocument();
  });

  it('renders all activity types in type filter', async () => {
    fetchActivities.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    expect(screen.getByText('All activity types')).toBeInTheDocument();
  });

  it('renders View link for each activity card', async () => {
    fetchActivities.mockResolvedValue({ items: mockActivities, total: 2, page: 1, pages: 1 });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /view/i }).length).toBe(2);
    });
  });
});

describe('ActivitiesPage — Admin', () => {
  beforeEach(() => vi.clearAllMocks());

  it('does NOT show Create activity link for admin', async () => {
    fetchActivities
      .mockResolvedValueOnce({ items: [], total: 0, page: 1, pages: 1 })
      .mockResolvedValueOnce({ items: mockActivities, total: 2, page: 1, pages: 1 });
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /create activity/i })).not.toBeInTheDocument();
    });
  });

  it('shows Teacher filter options based on activity creators', async () => {
    fetchActivities
      .mockResolvedValueOnce({ items: [], total: 0, page: 1, pages: 1 })
      .mockResolvedValueOnce({ items: mockActivities, total: 2, page: 1, pages: 1 });
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.getByText('Teacher')).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Jane Teacher' })).toBeInTheDocument();
    });
  });
});
