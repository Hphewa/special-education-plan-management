import { useEffect, useState } from 'react';
import SectionHeader from '../../components/common/SectionHeader';
import useAuth from '../../hooks/useAuth';
import paymentsService from '../../services/paymentsService';
import { getApiErrorMessage } from '../../services/apiClient';
import studentsService from '../../services/studentsService';
import { formatCurrency } from '../../utils/formatters';
import usePageTitle from '../../hooks/usePageTitle';

function PaymentsPage() {
  usePageTitle('Payments');
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  async function loadStudents() {
    setError('');

    try {
      const data =
        user?.role === 'ADMIN'
          ? await studentsService.getAll()
          : user?.role === 'PARENT'
            ? await studentsService.getMineAsParent()
            : [];

      setStudents(data ?? []);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Failed to load payment data.'));
    }
  }

  useEffect(() => {
    loadStudents();
  }, [user?.role]);

  async function handleCheckout(studentId) {
    try {
      const data = await paymentsService.createCheckoutSession(studentId);
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (checkoutError) {
      setError(getApiErrorMessage(checkoutError, 'Could not start checkout.'));
    }
  }

  async function handleSlipUpload(studentId, file) {
    if (!file) {
      return;
    }

    try {
      await paymentsService.uploadSlip(studentId, file);
      setStatus('Slip uploaded successfully.');
      loadStudents();
    } catch (uploadError) {
      setError(getApiErrorMessage(uploadError, 'Could not upload slip.'));
    }
  }

  async function handleApproval(studentId, action) {
    try {
      if (action === 'approve') {
        await paymentsService.approveSlip(studentId);
      } else {
        await paymentsService.rejectSlip(studentId);
      }
      setStatus(`Payment ${action}d successfully.`);
      loadStudents();
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, `Could not ${action} payment.`));
    }
  }

  return (
    <>
      <SectionHeader
        title="Payments"
        subtitle="Role-aware payment actions using the existing payment endpoints."
      />
      {user?.role === 'TEACHER' ? (
        <div className="theme-card mb-4 py-5 text-sm leading-6 theme-text-muted">
          Teacher accounts do not have payment endpoints in the backend.
        </div>
      ) : null}
      {status ? (
        <p className="theme-alert-success mb-4">
          {status}
        </p>
      ) : null}
      {error ? (
        <p className="theme-alert-error mb-4">
          {error}
        </p>
      ) : null}
      <section className="theme-grid">
        {students.map((student) => (
          <article key={student._id} className="theme-card">
            <h3 className="text-lg font-semibold text-theme-text">{student.fullName}</h3>
            <div className="theme-meta-list">
              <p>Payment status: {student.paymentStatus}</p>
              <p>Payment method: {student.paymentMethod}</p>
              <p>Term fee: {formatCurrency(student.termFeeAmount || 0, 'LKR')}</p>
            </div>
            {user?.role === 'PARENT' ? (
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className="theme-button-primary" onClick={() => handleCheckout(student._id)}>
                  Pay with Stripe
                </button>
                <label className="theme-button-secondary relative cursor-pointer overflow-hidden">
                  Upload slip
                  <input
                    className="absolute inset-0 cursor-pointer opacity-0"
                    type="file"
                    accept=".pdf,image/*"
                    onChange={(event) => handleSlipUpload(student._id, event.target.files?.[0])}
                  />
                </label>
              </div>
            ) : null}
            {user?.role === 'ADMIN' && student.paymentStatus === 'PENDING_APPROVAL' ? (
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className="theme-button-success" onClick={() => handleApproval(student._id, 'approve')}>
                  Approve
                </button>
                <button type="button" className="theme-button-danger" onClick={() => handleApproval(student._id, 'reject')}>
                  Reject
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </section>
    </>
  );
}

export default PaymentsPage;
