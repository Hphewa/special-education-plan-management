import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import SectionHeader from '../../components/common/SectionHeader';
import { routePaths } from '../../routes/routePaths';
import { getApiErrorMessage } from '../../services/apiClient';
import iepService from '../../services/iepService';
import { formatDate } from '../../utils/formatters';
import usePageTitle from '../../hooks/usePageTitle';

function IEPDetailsPage() {
  const { iepId } = useParams();
  usePageTitle('IEP Details');
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadPlan() {
      setIsLoading(true);
      setError('');

      try {
        const data = await iepService.getById(iepId);

        if (isMounted) {
          setPlan(data ?? null);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(getApiErrorMessage(loadError, 'Failed to load IEP details.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    if (iepId) {
      loadPlan();
    } else {
      setIsLoading(false);
      setError('IEP plan id is missing.');
    }

    return () => {
      isMounted = false;
    };
  }, [iepId]);

  function getTeacherLabel() {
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
        title="IEP details"
        subtitle="Full plan information for admin and teacher review."
        action={
          <Link to={routePaths.iep} className="theme-link">
            Back to IEP list
          </Link>
        }
      />
      {error ? <p className="theme-alert-error mb-4">{error}</p> : null}
      {isLoading ? <div className="theme-state-card">Loading IEP details...</div> : null}
      {!isLoading && !error && !plan ? (
        <div className="theme-state-card">No IEP plan details were found.</div>
      ) : null}
      {!isLoading && plan ? (
        <div className="space-y-4">
          <section className="theme-card">
            <h3 className="text-xl font-semibold text-theme-text">{plan.planTitle}</h3>
            <div className="mt-4 grid gap-3 text-sm text-theme-muted sm:grid-cols-2">
              <p><span className="font-semibold text-theme-text">Student:</span> {plan.studentName}</p>
              <p><span className="font-semibold text-theme-text">Teacher:</span> {getTeacherLabel()}</p>
              <p><span className="font-semibold text-theme-text">Status:</span> {plan.planStatus}</p>
              <p><span className="font-semibold text-theme-text">Academic year:</span> {plan.academicYear}</p>
              <p><span className="font-semibold text-theme-text">Start date:</span> {formatDate(plan.startDate)}</p>
              <p><span className="font-semibold text-theme-text">End date:</span> {formatDate(plan.endDate)}</p>
            </div>
          </section>

          <section className="theme-card">
            <h3 className="text-lg font-semibold text-theme-text">Strengths</h3>
            {plan.strengths?.length ? (
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-theme-muted">
                {plan.strengths.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-theme-muted">No strengths were added.</p>
            )}
          </section>

          <section className="theme-card">
            <h3 className="text-lg font-semibold text-theme-text">Challenges</h3>
            {plan.challenges?.length ? (
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-theme-muted">
                {plan.challenges.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-theme-muted">No challenges were added.</p>
            )}
          </section>

          <section className="theme-card">
            <h3 className="text-lg font-semibold text-theme-text">Priority Areas</h3>
            {plan.priorityAreas?.length ? (
              <div className="mt-4 space-y-3">
                {plan.priorityAreas.map((area, index) => (
                  <div key={`${area.category}-${index}`} className="rounded-2xl border border-theme-border p-4">
                    <p className="font-semibold text-theme-text">{area.category}</p>
                    <p className="mt-2 text-sm text-theme-muted">{area.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-theme-muted">No priority areas were added.</p>
            )}
          </section>

          <section className="theme-card">
            <h3 className="text-lg font-semibold text-theme-text">Goals</h3>
            {plan.goals?.length ? (
              <div className="mt-4 space-y-4">
                {plan.goals.map((goal, index) => (
                  <div key={goal._id || `${goal.goalTitle}-${index}`} className="rounded-2xl border border-theme-border p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h4 className="font-semibold text-theme-text">{goal.goalTitle}</h4>
                        <p className="mt-1 text-sm text-theme-muted">{goal.goalDescription || 'No description provided.'}</p>
                      </div>
                      <span className="rounded-full bg-theme-background px-3 py-1 text-xs font-semibold text-theme-primary">
                        {goal.goalStatus || 'Not Started'}
                      </span>
                    </div>
                    <div className="mt-4 grid gap-3 text-sm text-theme-muted sm:grid-cols-2 lg:grid-cols-3">
                      <p><span className="font-semibold text-theme-text">Category:</span> {goal.goalCategory}</p>
                      <p><span className="font-semibold text-theme-text">Measurement unit:</span> {goal.measurementUnit}</p>
                      <p><span className="font-semibold text-theme-text">Measurement method:</span> {goal.measurementMethod}</p>
                      <p><span className="font-semibold text-theme-text">Baseline:</span> {goal.baselineValue}</p>
                      <p><span className="font-semibold text-theme-text">Current:</span> {goal.currentValue}</p>
                      <p><span className="font-semibold text-theme-text">Target:</span> {goal.targetValue}</p>
                      <p><span className="font-semibold text-theme-text">Progress:</span> {goal.progressPercent ?? 0}%</p>
                      <p><span className="font-semibold text-theme-text">Review date:</span> {formatDate(goal.reviewDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-theme-muted">No goals were added.</p>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}

export default IEPDetailsPage;
