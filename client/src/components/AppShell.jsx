import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Button } from "./ui.jsx";
import { cls } from "../lib/utils.js";

const navByRole = {
  ADMIN: [
    { to: "/", label: "Overview" },
    { to: "/users", label: "Users" },
    { to: "/students", label: "Students" },
    { to: "/iep-plans", label: "IEP Plans" },
    { to: "/meetings", label: "Meetings" },
  ],
  TEACHER: [
    { to: "/", label: "Overview" },
    { to: "/students", label: "Students" },
    { to: "/iep-plans", label: "IEP Plans" },
    { to: "/activities", label: "Activities" },
    { to: "/assignments", label: "Assignments" },
    { to: "/meetings", label: "Meetings" },
  ],
  PARENT: [
    { to: "/", label: "Overview" },
    { to: "/students", label: "Children" },
    { to: "/iep-plans", label: "IEP Plans" },
    { to: "/assignments", label: "Assignments" },
    { to: "/meetings", label: "Meetings" },
    { to: "/payments", label: "Payments" },
  ],
};

export default function AppShell() {
  const { user, logout } = useAuth();
  const nav = navByRole[user?.role] || [];

  return (
    <div className="app-grid min-h-screen">
      <div className="mx-auto grid min-h-screen w-full max-w-[1600px] gap-6 p-4 lg:grid-cols-[300px_1fr] lg:p-6">
        <aside className="glass rounded-[32px] p-6 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[color:var(--accent)]">
              SEP Platform
            </p>
            <h2 className="section-title mt-3 text-2xl font-bold text-slate-900">
              Special Education Plan System
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Role-based workspace for admin, teacher, and parent collaboration.
            </p>
          </div>

          <div className="mt-8 rounded-[28px] bg-slate-900 p-5 text-white">
            <p className="text-xs uppercase tracking-[0.24em] text-orange-200">{user?.role}</p>
            <p className="mt-3 text-lg font-bold">{user?.fullName}</p>
            <p className="mt-1 text-sm text-slate-300">{user?.email}</p>
          </div>

          <nav className="mt-8 flex flex-col gap-2">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cls(
                    "rounded-2xl px-4 py-3 text-sm font-semibold transition",
                    isActive
                      ? "bg-orange-100 text-orange-900"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-8">
            <Button variant="secondary" className="w-full" onClick={logout}>
              Sign Out
            </Button>
          </div>
        </aside>

        <main className="fade-up min-w-0 py-2">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
