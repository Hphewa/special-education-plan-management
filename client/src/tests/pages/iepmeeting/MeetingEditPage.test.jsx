import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import MeetingEditPage from '../../../pages/iepmeeting/MeetingEditPage.jsx';

vi.mock('../../../pages/iepmeeting/meetingShared.js', () => ({
  buildMeetingPayload: vi.fn(() => ({})),
  createMeetingFormFromMeeting: vi.fn(() => ({
    title: '',
    meetingType: 'IEP_REVIEW',
    platform: 'ZOOM',
    startAt: '',
    durationMinutes: '',
    students: [],
    notes: '',
  })),
  fetchMeeting: vi.fn(),
  fetchMeetingStudents: vi.fn(),
  fetchReviewOptions: vi.fn(),
  getMeetingCreatorId: vi.fn((m) => m?.createdBy || ''),
  getMeetingTypeOptions: vi.fn(() => []),
  hasMeetingStarted: vi.fn(() => false),
  updateMeeting: vi.fn(),
  validateMeetingForm: vi.fn(() => null),
}));
vi.mock('../../../pages/iepmeeting/MeetingForm.jsx', () => ({
  default: () => <div>Meeting form</div>,
}));

import { fetchMeeting, fetchMeetingStudents } from '../../../pages/iepmeeting/meetingShared.js';

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };

const mockMeeting = {
  _id: 'm1',
  title: 'IEP Review',
  meetingType: 'IEP_REVIEW',
  platform: 'ZOOM',
  createdBy: 't1',
  startAt: new Date(Date.now() + 3600000).toISOString(),
};

function renderPage(user = teacherUser) {
  return render(
    <MemoryRouter initialEntries={['/meetings/m1/edit']}>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/meetings/:id/edit" element={<MeetingEditPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('MeetingEditPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    fetchMeeting.mockImplementation(() => new Promise(() => {}));
    fetchMeetingStudents.mockResolvedValue([]);
    renderPage();
    expect(screen.getByText(/loading meeting editor/i)).toBeInTheDocument();
  });

  it('renders Edit meeting heading after load (owner)', async () => {
    fetchMeeting.mockResolvedValue(mockMeeting);
    fetchMeetingStudents.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText(/edit.*iep review/i)).toBeInTheDocument();
    });
  });

  it('shows non-owner notice for different creator', async () => {
    const otherUser = { id: 't2', _id: 't2', role: 'TEACHER', fullName: 'Other' };
    fetchMeeting.mockResolvedValue(mockMeeting);
    fetchMeetingStudents.mockResolvedValue([]);
    await act(async () => { renderPage(otherUser); });
    await waitFor(() => {
      expect(screen.getByText(/only the user who created/i)).toBeInTheDocument();
    });
  });

  it('renders Back to meetings link', async () => {
    fetchMeeting.mockResolvedValue(mockMeeting);
    fetchMeetingStudents.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /back to meetings/i })).toBeInTheDocument();
    });
  });
});
