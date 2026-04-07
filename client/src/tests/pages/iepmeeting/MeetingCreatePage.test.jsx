import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import MeetingCreatePage from '../../../pages/iepmeeting/MeetingCreatePage.jsx';

vi.mock('../../../pages/iepmeeting/meetingShared.js', () => ({
  buildInitialMeetingForm: vi.fn(() => ({
    title: '',
    meetingType: 'IEP_REVIEW',
    platform: 'ZOOM',
    startAt: '',
    durationMinutes: '',
    students: [],
    notes: '',
    agenda: '',
    followUpItems: [],
  })),
  buildMeetingPayload: vi.fn(() => ({})),
  createMeeting: vi.fn(),
  fetchMeetingStudents: vi.fn(),
  fetchReviewOptions: vi.fn(),
  getMeetingTypeOptions: vi.fn(() => []),
  validateMeetingForm: vi.fn(() => null),
}));

vi.mock('../../../pages/iepmeeting/MeetingForm.jsx', () => ({
  default: ({ onSubmit }) => (
    <form onSubmit={onSubmit}>
      <button type="submit">Submit meeting</button>
    </form>
  ),
}));

import { fetchMeetingStudents } from '../../../pages/iepmeeting/meetingShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const adminUser = { id: 'a1', _id: 'a1', role: 'ADMIN', fullName: 'Admin' };

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <MeetingCreatePage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('MeetingCreatePage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Create meeting heading', async () => {
    fetchMeetingStudents.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Create meeting')).toBeInTheDocument();
    });
  });

  it('renders Back to meetings link', async () => {
    fetchMeetingStudents.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to meetings/i })).toBeInTheDocument();
    });
  });

  it('shows loading notice while students load', () => {
    fetchMeetingStudents.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading meeting setup/i)).toBeInTheDocument();
  });

  it('renders for admin user', async () => {
    fetchMeetingStudents.mockResolvedValue([]);
    await act(async () => { renderPage(adminUser); });
    await waitFor(() => {
      expect(screen.getByText('Create meeting')).toBeInTheDocument();
    });
  });
});
