import { useEffect, useState } from 'react';
import SectionHeader from '../../components/common/SectionHeader';
import useAuth from '../../hooks/useAuth';
import iepService from '../../services/iepService';
import reviewsService from '../../services/reviewsService';
import studentsService from '../../services/studentsService';
import translationService from '../../services/translationService';
import { getApiErrorMessage } from '../../services/apiClient';
import usePageTitle from '../../hooks/usePageTitle';

function DashboardPage() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const [summary, setSummary] = useState({
    students: 0,
    iepPlans: 0,
    meetings: 0,
  });
  const [translatedPreview, setTranslatedPreview] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const studentsPromise =
          user?.role === 'ADMIN'
            ? studentsService.getAll()
            : user?.role === 'TEACHER'
              ? studentsService.getMineAsTeacher()
              : studentsService.getMineAsParent();

        const meetingsPromise =
          user?.role === 'PARENT' ? reviewsService.getParentOverview() : reviewsService.getAll();

        const [students, meetings] = await Promise.all([studentsPromise, meetingsPromise]);

        let iepPlans = [];
        if (user?.role === 'ADMIN' || user?.role === 'TEACHER') {
          iepPlans = await iepService.getAll();
        }

        let translated = '';
        if (user?.role) {
          const translation = await translationService.translateText({
            text: 'Welcome to the special education plan management system.',
            target: 'si',
          });

          translated = translation?.translated ?? translation ?? '';
        }

        if (!isMounted) {
          return;
        }

        setSummary({
          students: students?.length ?? 0,
          iepPlans: iepPlans?.length ?? 0,
          meetings: Array.isArray(meetings) ? meetings.length : meetings?.meetings?.length ?? 0,
        });
        setTranslatedPreview(translated);
      } catch (loadError) {
        if (isMounted) {
          setError(getApiErrorMessage(loadError, 'Failed to load dashboard.'));
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [user?.role]);

  return (
    <>
      <SectionHeader
        title="Dashboard"
        subtitle="Live summary from your existing backend routes."
      />
      {error ? (
        <p className="theme-alert-error mb-4">
          {error}
        </p>
      ) : null}
      <section className="theme-grid mb-5">
        <article className="theme-card">
          <span className="theme-stat-label">Students</span>
          <strong className="theme-stat-value">{summary.students}</strong>
        </article>
        <article className="theme-card">
          <span className="theme-stat-label">IEP Plans</span>
          <strong className="theme-stat-value">{summary.iepPlans}</strong>
        </article>
        <article className="theme-card">
          <span className="theme-stat-label">Reviews / Meetings</span>
          <strong className="theme-stat-value">{summary.meetings}</strong>
        </article>
      </section>
      <section className="theme-card">
        <h3 className="text-lg font-semibold text-theme-text">Translation check</h3>
        <p className="theme-text-muted mt-3 text-sm leading-6">
          {translatedPreview || 'Translation preview will appear after a successful API call.'}
        </p>
      </section>
    </>
  );
}

export default DashboardPage;
