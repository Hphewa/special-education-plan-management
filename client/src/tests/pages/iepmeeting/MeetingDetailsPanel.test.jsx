import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import MeetingDetailsPanel from '../../../pages/iepmeeting/MeetingDetailsPanel.jsx';

vi.mock('../../../pages/iepmeeting/meetingShared.js', async () => {
  const actual = await vi.importActual('../../../pages/iepmeeting/meetingShared.js');
  return {
    ...actual,
    addMeetingRecording: vi.fn(),
    deleteMeetingRecording: vi.fn(),
    getMeetingTypeLabel: vi.fn((value) => value),
    getParentNames: vi.fn(() => 'Parent One'),
    getPlatformLabel: vi.fn((value) => value),
    getReminderLabel: vi.fn((value) => value),
    getStudentNames: vi.fn(() => 'Student One'),
  };
});

const baseMeeting = {
  _id: 'meeting-1',
  title: 'Support Review',
  meetingType: 'REVIEW',
  platform: 'GOOGLE_MEET',
  reminderOption: 'NONE',
  createdBy: { _id: 'teacher-1', fullName: 'Teacher One' },
  students: [],
  parentUsers: [],
  objectives: '',
  agendaNotes: '',
  googleEventLink: '',
  recordingUrl: '',
  listStatus: 'UPCOMING',
};

function renderPanel(meeting) {
  return render(
    <MeetingDetailsPanel
      meeting={meeting}
      detailLoading={false}
      canManageMeeting
      canEditMeeting
      onRefreshMeetings={vi.fn()}
    />
  );
}

describe('MeetingDetailsPanel open meeting link state', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-11T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('disables the meeting link before the meeting start time', () => {
    renderPanel({
      ...baseMeeting,
      meetingLink: 'https://meet.google.com/abc-defg-hij',
      startAt: '2026-04-11T11:00:00.000Z',
      endAt: '2026-04-11T12:00:00.000Z',
    });

    expect(screen.getByRole('button', { name: /open meeting link/i })).toBeDisabled();
    expect(screen.queryByRole('link', { name: /open meeting link/i })).not.toBeInTheDocument();
  });

  it('enables the meeting link while the meeting is ongoing', () => {
    renderPanel({
      ...baseMeeting,
      meetingLink: 'https://meet.google.com/abc-defg-hij',
      startAt: '2026-04-11T09:30:00.000Z',
      endAt: '2026-04-11T10:30:00.000Z',
    });

    const link = screen.getByRole('link', { name: /open meeting link/i });
    expect(link).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
  });

  it('disables the meeting link after the meeting end time', () => {
    renderPanel({
      ...baseMeeting,
      meetingLink: 'https://meet.google.com/abc-defg-hij',
      startAt: '2026-04-11T08:00:00.000Z',
      endAt: '2026-04-11T09:00:00.000Z',
      listStatus: 'COMPLETED',
    });

    expect(screen.getByRole('button', { name: /open meeting link/i })).toBeDisabled();
    expect(screen.queryByRole('link', { name: /open meeting link/i })).not.toBeInTheDocument();
  });
});
