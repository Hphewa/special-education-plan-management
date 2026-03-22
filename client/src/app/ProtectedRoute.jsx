import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

function ProtectedRoute() {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text">
        <div className="panel max-w-md text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">
            Session
          </p>
          <h1 className="mt-3 text-2xl font-semibold">Checking your account</h1>
          <p className="mt-3 text-sm text-muted">
            Restoring the saved login and loading the correct dashboard.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
