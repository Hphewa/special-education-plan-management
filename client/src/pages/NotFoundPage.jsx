import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-text">
      <div className="panel max-w-lg text-center">
        <p className="text-sm uppercase tracking-[0.35em] text-primary">404</p>
        <h1 className="mt-3 text-3xl font-semibold text-text">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          The route does not exist in the current frontend phase. Go back to the main dashboard.
        </p>
        <Link className="btn-primary mt-6 inline-flex" to="/">
          Return home
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
