import { useEffect, useState } from 'react';
import SectionHeader from '../../components/common/SectionHeader';
import useAuth from '../../hooks/useAuth';
import activityService from '../../services/activityService';
import { getApiErrorMessage } from '../../services/apiClient';
import usePageTitle from '../../hooks/usePageTitle';

function ActivitiesPage() {
  usePageTitle('Activities');
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadActivities() {
      if (user?.role !== 'ADMIN' && user?.role !== 'TEACHER') {
        setIsLoading(false);
        return;
      }

      try {
        const data = await activityService.getAll();
        if (isMounted) {
          setActivities(data?.items ?? []);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(getApiErrorMessage(loadError, 'Failed to load activities.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadActivities();

    return () => {
      isMounted = false;
    };
  }, [user?.role]);

  return (
    <>
      <SectionHeader
        title="Activities"
        subtitle="Activity library connected to the current backend."
      />
      {user?.role === 'PARENT' ? (
        <div className="theme-card mb-4 py-5 text-sm leading-6 theme-text-muted">
          Parent accounts do not have access to the activities list.
        </div>
      ) : null}
      {error ? (
        <p className="theme-alert-error mb-4">
          {error}
        </p>
      ) : null}
      {isLoading ? (
        <div className="theme-state-card">
          Loading activities...
        </div>
      ) : null}
      {!isLoading && !!activities.length ? (
        <section className="theme-grid">
          {activities.map((activity) => (
            <article key={activity._id} className="theme-card">
              <h3 className="text-lg font-semibold text-theme-text">{activity.title}</h3>
              <p className="mt-2 text-sm font-medium text-theme-primary">Type: {activity.type}</p>
              <p className="theme-text-muted mt-3 text-sm leading-6">{activity.description}</p>
            </article>
          ))}
        </section>
      ) : null}
    </>
  );
}

export default ActivitiesPage;
