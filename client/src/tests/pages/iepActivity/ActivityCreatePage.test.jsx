import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import ActivityCreatePage from '../../../pages/iepActivity/ActivityCreatePage.jsx';

vi.mock('../../../pages/iepActivity/activityShared.js', () => ({
  createActivityForm: vi.fn(() => ({
    title: '',
    description: '',
    type: 'READING',
    requirements: [],
    quizQuestions: [],
    resourceFiles: [],
  })),
  validateActivityForm: vi.fn(() => null),
  buildActivityPayload: vi.fn(() => ({})),
  createActivity: vi.fn(),
  uploadActivityResourceFile: vi.fn(),
  uploadActivityQuizMedia: vi.fn(),
  ACTIVITY_TYPES: ['READING', 'LISTENING', 'DRAWING', 'SPEAKING', 'QUIZ', 'PRACTICE', 'OTHER'],
  titleize: vi.fn((s) => s),
}));

vi.mock('../../../pages/iepActivity/ActivityForm.jsx', () => ({
  default: ({ onSubmit, submitLabel, error }) => (
    <div>
      <button onClick={onSubmit}>{submitLabel}</button>
      {error ? <p>{error}</p> : null}
    </div>
  ),
}));

const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: teacherUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <ActivityCreatePage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ActivityCreatePage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Create activity heading', async () => {
    await act(async () => { renderPage(); });
    expect(screen.getAllByText('Create activity').length).toBeGreaterThan(0);
  });

  it('renders Back to library link', async () => {
    await act(async () => { renderPage(); });
    expect(screen.getByRole('link', { name: /back to library/i })).toBeInTheDocument();
  });

  it('renders Teacher eyebrow', async () => {
    await act(async () => { renderPage(); });
    expect(screen.getByText('Teacher')).toBeInTheDocument();
  });
});
