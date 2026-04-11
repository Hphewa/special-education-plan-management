import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import PaymentsPage from '../../../pages/iepStudent/PaymentsPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn() },
}));
vi.mock('../../../components/students/PaymentOptionsSection.jsx', () => ({
  default: ({ student }) => <div>Payment options for {student.fullName}</div>,
}));

import api from '../../../lib/api.js';

const parentUser = { id: 'p1', _id: 'p1', role: 'PARENT', fullName: 'Parent' };

const mockStudents = [
  { _id: 's1', fullName: 'Alice Smith', enrolmentStatus: 'ACTIVE', paymentStatus: 'NOT_PAID' },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: parentUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <PaymentsPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

function renderPageAt(entry = '/payments') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthContext.Provider value={{ user: parentUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <PaymentsPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('PaymentsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Payments heading', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(); });
    expect(screen.getByText('Payments')).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading payment options/i)).toBeInTheDocument();
  });

  it('shows empty state when no linked students', async () => {
    api.get.mockResolvedValue({ data: [] });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('No linked students')).toBeInTheDocument();
    });
  });

  it('renders payment options for linked students', async () => {
    api.get.mockResolvedValue({ data: mockStudents });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Payment options for Alice Smith')).toBeInTheDocument();
    });
  });

  it('shows error notice when API fails', async () => {
    api.get.mockRejectedValue({ response: { data: { message: 'Unauthorized access' } } });
    await act(async () => { renderPage(); });
    await waitFor(() => {
      expect(screen.getByText('Unauthorized access')).toBeInTheDocument();
    });
  });

  it('shows only the selected child when studentId is provided in the URL', async () => {
    api.get.mockResolvedValue({
      data: [
        { _id: 's1', fullName: 'Alice Smith', enrolmentStatus: 'ACTIVE', paymentStatus: 'NOT_PAID' },
        { _id: 's2', fullName: 'Bob Jones', enrolmentStatus: 'ACTIVE', paymentStatus: 'NOT_PAID' },
      ],
    });

    await act(async () => { renderPageAt('/payments?studentId=s2'); });

    await waitFor(() => {
      expect(screen.getByText('Payment options for Bob Jones')).toBeInTheDocument();
    });

    expect(screen.queryByText('Payment options for Alice Smith')).not.toBeInTheDocument();
  });
});
