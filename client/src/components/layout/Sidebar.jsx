import { NavLink } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { appNavigation } from '../../utils/constants';

function Sidebar() {
  const { user } = useAuth();
  const items = appNavigation.filter((item) => !item.roles || item.roles.includes(user?.role));
  const initials = (user?.fullName ?? 'SEPMS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <aside className="theme-sidebar px-4 py-5 lg:px-5 lg:py-8">
      <div className="flex h-full flex-col">
        <div className="rounded-[30px] border border-theme-border/70 bg-theme-surface/90 p-5 shadow-panel backdrop-blur">
          <div className="flex items-start gap-3">
            <div className="theme-sidebar-badge">{initials || 'S'}</div>
            <div>
              <span className="theme-sidebar-eyebrow block">SEPMS</span>
              <strong className="mt-1 block text-xl font-semibold tracking-tight text-theme-text">
                Plan Management
              </strong>
              <p className="mt-2 text-sm leading-6 text-theme-muted">
                A calmer workspace for planning support, tracking progress, and preparing reviews.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-[26px] border border-theme-border/70 bg-theme-surface/75 px-4 py-3 shadow-soft">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-theme-background text-sm font-bold uppercase tracking-[0.12em] text-theme-primary">
            {initials || 'S'}
          </div>
          <div className="min-w-0">
            <strong className="block truncate text-sm font-semibold text-theme-text">
              {user?.fullName ?? 'Guest User'}
            </strong>
            <p className="truncate text-xs text-theme-muted">
              {user?.role ?? 'Workspace access'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 px-1">
          <span className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-theme-muted">
            Navigation
          </span>
          <span className="theme-sidebar-divider" />
        </div>

        <nav className="mt-3 grid gap-1.5" aria-label="Primary">
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `${isActive ? 'theme-nav-link theme-nav-link-active' : 'theme-nav-link'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="theme-support-note mt-6 hidden lg:block">
          Keep plans easy to review:
          <br />
          use summaries in lists and open full student support details only when needed.
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
