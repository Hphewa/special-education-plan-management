import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import MeetingListPage from '../../../pages/iepmeeting/MeetingListPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  cancelActiveRequests: vi.fn(),
  isRequestCanceled: vi.fn(() => false),
  default: { get: vi.fn(), delete: vi.fn() },
}));
vi.mock('../../../pages/iepmeeting/meetingShared.js', () => ({
  fetchMeetings: vi.fn(),
  fetchMeeting: vi.fn(),
  deleteMeeting: vi.fn(),
  getMeetingCreatorId: vi.fn((m) => m?.createdBy || ''),
  getMeetingTypeFilterOptions: vi.fn(() => []),
  getMeetingTypeLabel: vi.fn((t) => t),
  getPlatformLabel: vi.fn((p) => p),
  getStudentNames: vi.fn(() => 'Alice'),
  hasMeetingStarted: vi.fn(() => false),
  meetingMatchesQuery: vi.fn(() => true),
}));
import { fetchMeetings } from '../../../pages/iepmeeting/meetingShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser  = { id: 'p1', _id: 'p1', role: 'PARENT',  fullName: 'Parent' };

const mockMeetings = [
  { _id: 'm1', title: 'IEP Review Meeting',  meetingType: 'IEP_REVIEW',         listStatus: 'UPCOMING',   platform: 'ZOOM',        createdBy: 't1', startAt: new Date().toISOString() },
  { _id: 'm2', title: 'Parent Conference',   meetingType: 'PARENT_CONFERENCE',  listStatus: 'COMPLETED',  platform: 'GOOGLE_MEET', createdBy: 't1', startAt: new Date().toISOString() },
];

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <MeetingListPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('MeetingListPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Meeting list heading', async () => {
    fetchMeetings.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(screen.getByText('Meeting list and follow-up')).toBeInTheDocument();
  });

  it('renders Schedule meeting link for teacher', async () => {
    fetchMeetings.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(screen.getByRole('link', { name: /schedule meeting/i })).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    fetchMeetings.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading meetings/i)).toBeInTheDocument();
  });

  it('renders meeting titles from API', async () => {
    fetchMeetings.mockResolvedValue(mockMeetings);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('IEP Review Meeting')).toBeInTheDocument();
      expect(screen.getByText('Parent Conference')).toBeInTheDocument();
    });
  });

  it('shows empty state when no meetings', async () => {
    fetchMeetings.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('No meetings found')).toBeInTheDocument();
    });
  });

  it('shows Total meetings stat card', async () => {
    fetchMeetings.mockResolvedValue(mockMeetings);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Total meetings')).toBeInTheDocument();
    });
  });

  it('shows Upcoming stat card', async () => {
    fetchMeetings.mockResolvedValue(mockMeetings);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      // "Upcoming" appears both in stat card label and as a badge on meeting rows
      expect(screen.getAllByText('Upcoming').length).toBeGreaterThan(0);
    });
  });

  it('shows error notice when fetchMeetings fails', async () => {
    fetchMeetings.mockRejectedValue({ response: { data: { message: 'Load failed' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Load failed')).toBeInTheDocument();
    });
  });

  it('shows View button on each meeting row', async () => {
    fetchMeetings.mockResolvedValue(mockMeetings);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /view/i }).length).toBeGreaterThan(0);
    });
  });
});

describe('MeetingListPage — Parent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('does NOT show Schedule meeting link for parent', async () => {
    fetchMeetings.mockResolvedValue([]);
    await act(async () => { renderPage(parentUser); });
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /schedule meeting/i })).not.toBeInTheDocument();
    });
  });
});
