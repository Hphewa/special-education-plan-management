import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../../context/authContext.js';
import PaymentReturnPage from '../../../pages/iepStudent/PaymentReturnPage.jsx';

vi.mock('../../../lib/api.js', () => ({
  default: { get: vi.fn() },
}));
vi.mock('../../../components/students/StudentStatusBadges.jsx', () => ({
  default: () => <div>Status badges</div>,
}));

import api from '../../../lib/api.js';

const parentUser = { id: 'p1', _id: 'p1', role: 'PARENT', fullName: 'Parent' };

const mockStudent = {
  _id: 's1',
  fullName: 'Alice Smith',
  studentCode: 'STU001',
  enrolmentStatus: 'ACTIVE',
  paymentStatus: 'PAID_AUTO',
  paymentMethod: 'STRIPE',
  termFeeAmount: 5000,
};

function renderPage(mode = 'success') {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: parentUser, token: 'tok', isAuthenticated: true, booting: false }}>
        <PaymentReturnPage mode={mode} />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('PaymentReturnPage — success mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('sep-stripe-return-student-id', 's1');
  });

  it('renders Payment submitted heading', async () => {
    api.get.mockResolvedValue({ data: mockStudent });
    await act(async () => { renderPage('success'); });
    expect(screen.getByText('Payment submitted')).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage('success');
    expect(screen.getByText(/checking the latest stripe payment status/i)).toBeInTheDocument();
  });

  it('renders student name after load', async () => {
    api.get.mockResolvedValue({ data: mockStudent });
    await act(async () => { renderPage('success'); });
    await waitFor(() => {
      expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    });
  });

  it('renders Open payments link', async () => {
    api.get.mockResolvedValue({ data: mockStudent });
    await act(async () => { renderPage('success'); });
    await waitFor(() => {
      const link = screen.getByRole('link', { name: /open payments/i });
      expect(link).toBeInTheDocument();
      expect(link.getAttribute('href')).toBe('/payments?studentId=s1');
    });
  });

  it('shows error when no studentId in localStorage', async () => {
    localStorage.removeItem('sep-stripe-return-student-id');
    await act(async () => { renderPage('success'); });
    await waitFor(() => {
      expect(screen.getByText(/could not find the payment details/i)).toBeInTheDocument();
    });
  });
});

describe('PaymentReturnPage — cancel mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('sep-stripe-return-student-id', 's1');
  });

  it('renders Stripe checkout canceled heading', async () => {
    api.get.mockResolvedValue({ data: mockStudent });
    await act(async () => { renderPage('cancel'); });
    expect(screen.getByText('Stripe checkout canceled')).toBeInTheDocument();
  });

  it('shows checkout canceled notice', async () => {
    api.get.mockResolvedValue({ data: mockStudent });
    await act(async () => { renderPage('cancel'); });
    await waitFor(() => {
      expect(screen.getByText(/checkout was canceled/i)).toBeInTheDocument();
    });
  });
});
