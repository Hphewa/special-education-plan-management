import { useMemo } from "react";
import { useAuth } from "../../hooks/useAuth";
import StatusBadge from "../common/StatusBadge";

const roleContent = {
  ADMIN: {
    heading: "Admin dashboard",
    description: "Manage users, monitor students, and track system-wide activity.",
  },
  TEACHER: {
    heading: "Teacher dashboard",
    description: "Review assigned students, meetings, and IEP planning progress.",
  },
  PARENT: {
    heading: "Parent dashboard",
    description: "Follow your child, payment status, and upcoming school meetings.",
  },
};

function AppShell({ children }) {
  const { user, logout } = useAuth();

  const content = useMemo(() => roleContent[user?.role] || roleContent.PARENT, [user?.role]);

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top_left,_rgba(79,134,198,0.18),_transparent_28%),radial-gradient(circle_at_top_right,_rgba(244,201,93,0.18),_transparent_24%)]" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="panel mb-6 overflow-hidden">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-primary">SEP Management</p>
              <h1 className="mt-3 text-3xl font-semibold text-text">{content.heading}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                {content.description}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="rounded-2xl border border-primary/10 bg-background px-4 py-3">
                <p className="text-sm font-medium text-text">{user?.fullName}</p>
                <p className="text-sm text-muted">{user?.email}</p>
                <div className="mt-3">
                  <StatusBadge value={user?.role} />
                </div>
              </div>
              <button className="btn-secondary" type="button" onClick={logout}>
                Logout
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

export default AppShell;
