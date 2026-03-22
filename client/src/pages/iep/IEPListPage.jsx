import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import SectionHeader from '../../components/common/SectionHeader';
import useAuth from '../../hooks/useAuth';
import { routePaths } from '../../routes/routePaths';
import { getApiErrorMessage } from '../../services/apiClient';
import iepService from '../../services/iepService';
import { formatDate } from '../../utils/formatters';
import usePageTitle from '../../hooks/usePageTitle';

function IEPListPage() {
  usePageTitle('IEP Plans');
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadPlans() {
      if (user?.role !== 'ADMIN' && user?.role !== 'TEACHER') {
        setIsLoading(false);
        return;
      }

      try {
        const data = await iepService.getAll();
        if (isMounted) {
          setPlans(data ?? []);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(getApiErrorMessage(loadError, 'Failed to load IEP plans.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadPlans();

    return () => {
      isMounted = false;
    };
  }, [user?.role]);

  function getTeacherLabel(plan) {
    const creator = plan?.createdByTeacherId;

    if (!creator) {
      return 'Teacher information unavailable';
    }

    if (typeof creator === 'object') {
      return creator.fullName || creator.email || 'Teacher information unavailable';
    }

    return `Teacher ID: ${creator}`;
  }

  return (
    <>
      <SectionHeader
        title="IEP Plans"
        subtitle={
          user?.role === 'ADMIN'
            ? 'Admin can review all IEP plans created by teachers.'
            : 'Teachers can review the IEP plans they created.'
        }
      />
      {user?.role === 'PARENT' ? (
        <div className="theme-card mb-4 py-5 text-sm leading-6 theme-text-muted">
          Parent accounts do not have a backend list endpoint for all IEP plans. They can access
          plan details only through specific linked records.
        </div>
      ) : null}
      {error ? (
        <p className="theme-alert-error mb-4">
          {error}
        </p>
      ) : null}
      {isLoading ? (
        <div className="theme-state-card">
          Loading IEP plans...
        </div>
      ) : null}
      {!isLoading && !plans.length ? (
        <div className="theme-state-card">
          No IEP plans were returned for this account.
        </div>
      ) : null}
      {!isLoading && !!plans.length ? (
        <section className="theme-grid">
          {plans.map((plan) => (
            <article key={plan._id} className="theme-card">
              <h3 className="text-lg font-semibold text-theme-text">{plan.planTitle}</h3>
              <div className="theme-meta-list">
                <p>Student: {plan.studentName}</p>
                {user?.role === 'ADMIN' ? <p>Created by: {getTeacherLabel(plan)}</p> : null}
                <p>Status: {plan.planStatus}</p>
                <p>Academic year: {plan.academicYear}</p>
                <p>Start: {formatDate(plan.startDate)}</p>
                <p>End: {formatDate(plan.endDate)}</p>
              </div>
              <div className="mt-5">
                <Link
                  to={routePaths.iepDetails.replace(':iepId', plan._id)}
                  className="theme-button-primary"
                >
                  View details
                </Link>
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </>
  );
}

export default IEPListPage;
