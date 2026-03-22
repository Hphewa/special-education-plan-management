import { useState } from 'react';
import { Link } from 'react-router-dom';
import SectionHeader from '../../components/common/SectionHeader';
import { getApiErrorMessage } from '../../services/apiClient';
import authService from '../../services/authService';
import { routePaths } from '../../routes/routePaths';
import usePageTitle from '../../hooks/usePageTitle';

function ForgotPasswordPage() {
  usePageTitle('Forgot Password');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    setIsSubmitting(true);

    try {
      const response = await authService.forgotPassword({ email });
      setMessage(response?.message ?? 'If the email exists, a reset link was sent.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not send reset request.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="theme-page flex items-center justify-center px-4 py-8">
      <section className="theme-card-soft w-full max-w-xl">
        <SectionHeader
          title="Reset password"
          subtitle="This sends the existing backend password reset email."
        />
        <form className="my-6 grid gap-5" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-medium text-theme-text">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="staff@school.org"
              required
              className="theme-input"
            />
          </label>
          {message ? (
            <p className="theme-alert-success">
              {message}
            </p>
          ) : null}
          {error ? (
            <p className="theme-alert-error">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={isSubmitting} className="theme-button-primary px-5 py-3.5">
            {isSubmitting ? 'Sending...' : 'Send reset link'}
          </button>
        </form>
        <Link to={routePaths.login} className="theme-link">
          Back to login
        </Link>
      </section>
    </div>
  );
}

export default ForgotPasswordPage;
