import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import StudentDetailsPage from '../../../pages/iepStudent/StudentDetailsPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));
vi.mock('../../../components/students/NotifyParentModal.jsx', () => ({
  default: () => <div>Notify modal</div>,
}));
vi.mock('../../../components/students/PaymentOptionsSection.jsx', () => ({
  default: () => <div>Payment options</div>,
}));
vi.mock('../../../components/students/PaymentApprovalActions.jsx', () => ({
  default: () => <div>Approval actions</div>,
}));
vi.mock('../../../components/students/StudentStatusBadges.jsx', () => ({
  default: () => <div>Status badges</div>,
}));
vi.mock('../../../components/students/StudentForm.jsx', () => ({
  default: () => <div>Student form</div>,
}));

import api from '../../../lib/api.js';

const adminUser   = { id: 'a1', _id: 'a1', role: 'ADMIN',   fullName: 'Admin' };
const teacherUser = { id: 't1', _id: 't1', role: 'TEACHER', fullName: 'Teacher' };
const parentUser  = { id: 'p1', _id: 'p1', role: 'PARENT',  fullName: 'Parent' };

const mockStudent = {
  _id: 's1',
  fullName: 'Alice Smith',
  studentCode: 'STU001',
  dob: '2012-03-15',
  gender: 'FEMALE',
  studentClass: 'Grade 3',
  category: 'ADHD',
  enrolmentStatus: 'ACTIVE',
  paymentStatus: 'PAID_AUTO',
  paymentMethod: 'STRIPE',
  termFeeAmount: 5000,
  assignedTeacher: { fullName: 'Mr. Brown', _id: 't1' },
  parentInfo: { name: 'Jane Smith', email: 'jane@example.com', phone: '0771234567' },
  profileExtensions: {},
  emergencyUploads: [],
  paymentSlip: {},
  stripe: {},
};

function renderPage(user = adminUser) {
  return render(
    <MemoryRouter initialEntries={['/students/s1']}>
      <AuthContext.Provider value={{ user, token: 'tok', isAuthenticated: true, booting: false }}>
        <Routes>
          <Route path="/students/:id" element={<StudentDetailsPage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('StudentDetailsPage — Admin', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading state initially', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading student profile/i)).toBeInTheDocument();
  });

  it('renders student full name after load', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/users')) return Promise.resolve({ data: { items: [] } });
      return Promise.resolve({ data: mockStudent });
    });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText('Alice Smith').length).toBeGreaterThan(0);
    });
  });

  it('renders Student details heading', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/users')) return Promise.resolve({ data: { items: [] } });
      return Promise.resolve({ data: mockStudent });
    });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Student details')).toBeInTheDocument();
    });
  });

  it('shows error when API fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Student not found' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getAllByText(/student not found/i).length).toBeGreaterThan(0);
    });
  });
});

describe('StudentDetailsPage — Teacher', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Student details for teacher', async () => {
    api.get.mockResolvedValue({ data: mockStudent });
    await act(async () => { renderPage(teacherUser); });
    await waitFor(() => {
      expect(screen.getByText('Student details')).toBeInTheDocument();
    });
  });
});

describe('StudentDetailsPage — Parent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Child profile heading for parent', async () => {
    api.get.mockResolvedValue({ data: mockStudent });
    await act(async () => { renderPage(parentUser); });
    await waitFor(() => {
      expect(screen.getByText('Child profile')).toBeInTheDocument();
    });
  });
});
