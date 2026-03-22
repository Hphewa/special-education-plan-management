import { useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { routeTitles } from '../../utils/constants';

function Navbar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const title =
    routeTitles[location.pathname] ??
    (location.pathname.startsWith('/students/')
      ? 'Student Details'
      : location.pathname.startsWith('/iep/')
        ? 'IEP Details'
        : 'Special Education Plan Management');

  return (
    <header className="theme-card px-5 py-5 sm:px-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-theme-muted">
            Special Education Plan Management System
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-theme-text">{title}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-theme-muted">
            A supportive dashboard for teachers, parents, and administrators working together on
            student plans, progress, and review meetings.
          </p>
        </div>
        <button type="button" className="theme-button-ghost w-full lg:w-auto" onClick={logout}>
          Sign out
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex w-full items-center gap-3 rounded-[24px] border border-theme-border/80 bg-theme-background/90 px-4 py-3 sm:w-auto">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-theme-primary/12 text-sm font-bold uppercase tracking-[0.2em] text-theme-primary">
            {(user?.fullName ?? 'Guest')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join('') || 'G'}
          </div>
          <div>
            <strong className="block text-sm font-semibold text-theme-text">
              {user?.fullName ?? 'Guest'}
            </strong>
            <p className="text-xs uppercase tracking-[0.18em] text-theme-muted">{user?.role ?? 'No role'}</p>
          </div>
        </div>
        <div className="inline-flex items-center rounded-full bg-theme-secondary/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-theme-secondary">
          Student-centered workspace
        </div>
      </div>
    </header>
  );
}

export default Navbar;
