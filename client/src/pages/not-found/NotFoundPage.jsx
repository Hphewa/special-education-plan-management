import { Link } from 'react-router-dom';
import SectionHeader from '../../components/common/SectionHeader';
import { routePaths } from '../../routes/routePaths';
import usePageTitle from '../../hooks/usePageTitle';

function NotFoundPage() {
  usePageTitle('Not Found');

  return (
    <div className="theme-page flex min-h-screen items-center justify-center px-4 py-8">
      <section className="theme-card-soft w-full max-w-xl">
        <SectionHeader
          title="Page not found"
          subtitle="The route does not exist in the current client scaffold."
        />
        <Link to={routePaths.dashboard} className="theme-link">
          Return to dashboard
        </Link>
      </section>
    </div>
  );
}

export default NotFoundPage;
