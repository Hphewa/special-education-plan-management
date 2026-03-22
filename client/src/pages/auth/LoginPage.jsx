import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import SectionHeader from '../../components/common/SectionHeader';
import useAuth from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/apiClient';
import { routePaths } from '../../routes/routePaths';
import usePageTitle from '../../hooks/usePageTitle';

function LoginPage() {
  usePageTitle('Login');
  const navigate = useNavigate();
  const { login, isAuthenticated, clearAuthError, authError } = useAuth();
  const [form, setForm] = useState({
    email: '',
    password: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={routePaths.dashboard} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');
    clearAuthError();

    try {
      await login(form);
      navigate(routePaths.dashboard, { replace: true });
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'Login failed.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="theme-page flex items-center justify-center px-4 py-8">
      <section className="theme-card-soft w-full max-w-xl">
        <SectionHeader
          title="Sign in"
          subtitle="Use your existing backend credentials to access the system."
        />
        <form className="my-6 grid gap-5" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-medium text-theme-text">
            Email
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="staff@school.org"
              autoComplete="email"
              required
              className="theme-input"
            />
          </label>
          <label className="grid gap-2 text-sm font-medium text-theme-text">
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="theme-input"
            />
          </label>
          {error || authError ? (
            <p className="theme-alert-error">
              {error || authError}
            </p>
          ) : null}
          <button type="submit" disabled={isSubmitting} className="theme-button-primary px-5 py-3.5">
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <Link to={routePaths.forgotPassword} className="theme-link">
          Forgot password?
        </Link>
      </section>
    </div>
  );
}

export default LoginPage;
