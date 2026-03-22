import { Navigate, Outlet } from 'react-router-dom';
import LoadingState from '../components/common/LoadingState';
import useAuth from '../hooks/useAuth';
import { routePaths } from './routePaths';

function ProtectedRoute() {
  const { isAuthenticated, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return (
      <div className="theme-page flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <LoadingState label="Restoring session..." />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={routePaths.login} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
