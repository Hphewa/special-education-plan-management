import { useEffect, useState } from 'react';
import SectionHeader from '../../components/common/SectionHeader';
import useAuth from '../../hooks/useAuth';
import reviewsService from '../../services/reviewsService';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate } from '../../utils/formatters';
import usePageTitle from '../../hooks/usePageTitle';

function ReviewsPage() {
  usePageTitle('Reviews');
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadReviews() {
      try {
        const data =
          user?.role === 'PARENT'
            ? await reviewsService.getParentOverview()
            : await reviewsService.getAll();

        if (isMounted) {
          setReviews(Array.isArray(data) ? data : data?.meetings ?? []);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(getApiErrorMessage(loadError, 'Failed to load reviews.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      isMounted = false;
    };
  }, [user?.role]);

  return (
    <>
      <SectionHeader
        title="Reviews"
        subtitle="Meetings and review sessions loaded from the backend meeting module."
      />
      {error ? (
        <p className="theme-alert-error mb-4">
          {error}
        </p>
      ) : null}
      {isLoading ? (
        <div className="theme-state-card">
          Loading reviews...
        </div>
      ) : null}
      {!isLoading && !!reviews.length ? (
        <section className="theme-grid">
          {reviews.map((review) => (
            <article key={review._id} className="theme-card">
              <h3 className="text-lg font-semibold text-theme-text">{review.title}</h3>
              <div className="theme-meta-list">
                <p>Type: {review.meetingType}</p>
                <p>Status: {review.listStatus}</p>
                <p>Start: {formatDate(review.startAt)}</p>
                <p>Platform: {review.platform}</p>
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </>
  );
}

export default ReviewsPage;
