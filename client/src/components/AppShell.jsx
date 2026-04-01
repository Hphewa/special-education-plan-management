import { useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Footer from "./Footer.jsx";
import BrandLogo from "./BrandLogo.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { Button, Badge } from "./ui.jsx";
import { cls } from "../lib/utils.js";
import { APP_NAV_BY_ROLE, getPageDetails, SYSTEM_NAME } from "../lib/appMeta.js";

function NavItem({ item, onSelect }) {
  return (
    <NavLink
      to={item.to}
      onClick={onSelect}
      className={({ isActive }) =>
        cls(
          "group rounded-[24px] px-4 py-3 transition",
          isActive
            ? "bg-white text-slate-900 shadow-[0_10px_24px_rgba(111,110,92,0.12)]"
            : "text-slate-600 hover:bg-white/75 hover:text-slate-900"
        )
      }
    >
      {({ isActive }) => (
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">{item.label}</p>
            <p className="mt-1 text-xs text-slate-500">{item.hint}</p>
          </div>
          <span
            className={cls(
              "mt-1 h-2.5 w-2.5 rounded-full transition",
              isActive ? "bg-[color:var(--accent-deep)]" : "bg-transparent group-hover:bg-[color:var(--highlight-strong)]"
            )}
          />
        </div>
      )}
    </NavLink>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems = APP_NAV_BY_ROLE[user?.role] || [];
  const page = useMemo(() => getPageDetails(location.pathname), [location.pathname]);
  const isAdmin = user?.role === "ADMIN";
  const isAdminDashboard = user?.role === "ADMIN" && location.pathname === "/dashboard";
  const isTeacherDashboard = user?.role === "TEACHER" && location.pathname === "/dashboard";
  const isParentDashboard = user?.role === "PARENT" && location.pathname === "/dashboard";
  const useSingleColumnLayout = isTeacherDashboard || isAdmin || isParentDashboard;
  const showTopPanel = !isTeacherDashboard && !isAdminDashboard && !isParentDashboard;

  return (
    <div className="app-grid min-h-screen px-3 py-3 md:px-4 md:py-4">
      <div
        className={[
          "mx-auto grid min-h-screen w-full max-w-[1600px] gap-4",
          useSingleColumnLayout ? "grid-cols-1" : "lg:grid-cols-[300px_minmax(0,1fr)]",
        ].join(" ")}
      >
        {!useSingleColumnLayout ? (
          <div className="lg:hidden">
            <div className="soft-card flex items-center justify-between rounded-[28px] px-4 py-4">
              <div className="flex items-center gap-3">
                <BrandLogo compact />
                <div>
                  <p className="section-title text-lg font-bold text-slate-900">{SYSTEM_NAME}</p>
                  <p className="text-xs uppercase tracking-[0.22em] text-slate-500">{user?.role}</p>
                </div>
              </div>
              <Button variant="secondary" onClick={() => setMenuOpen((open) => !open)}>
                {menuOpen ? "Close menu" : "Menu"}
              </Button>
            </div>
          </div>
        ) : null}

        {!useSingleColumnLayout ? (
          <aside
            className={cls(
              "soft-card fixed inset-y-3 left-3 z-30 w-[min(88vw,320px)] rounded-[32px] p-5 transition duration-300 lg:static lg:inset-auto lg:w-auto lg:translate-x-0 lg:p-6",
              menuOpen ? "translate-x-0" : "-translate-x-[115%]",
              "lg:flex lg:h-auto lg:flex-col"
            )}
          >
            <div className="flex h-full flex-col">
              <div className="flex items-start gap-3">
                <BrandLogo />
                <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-[color:var(--accent-deep)]">
                  Special education
                </p>
                <h2 className="section-title mt-3 text-2xl font-bold text-slate-900">{SYSTEM_NAME}</h2>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  A clearer workspace for plans, activities, meetings, and family communication.
                </p>
                </div>
              </div>

              <div className="mt-6 rounded-[28px] bg-white/78 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{user?.fullName}</p>
                    <p className="mt-1 text-sm text-slate-600">{user?.email}</p>
                  </div>
                  <Badge tone="blue">{user?.role}</Badge>
                </div>
              </div>

              <nav className="mt-6 flex flex-1 flex-col gap-2">
                {navItems.map((item) => (
                  <NavItem key={item.to} item={item} onSelect={() => setMenuOpen(false)} />
                ))}
              </nav>

              <div className="mt-6 flex flex-col gap-3">
                <div className="rounded-[22px] bg-white/72 px-4 py-3 text-sm text-slate-600">
                  Current section: <span className="font-semibold text-slate-900">{page.section}</span>
                </div>
                <Link to="/change-password">
                  <Button variant="secondary" className="w-full">
                    Change password
                  </Button>
                </Link>
                <Button className="w-full" onClick={logout}>
                  Logout
                </Button>
              </div>
            </div>
          </aside>
        ) : null}

        {!useSingleColumnLayout && menuOpen ? (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-20 bg-slate-900/20 lg:hidden"
            onClick={() => setMenuOpen(false)}
          />
        ) : null}

        <div className="fade-up w-full min-w-0 flex-1">
          {showTopPanel ? (
            <div className="soft-card mb-4 rounded-[32px] px-5 py-5 md:px-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--accent-deep)]">
                    {page.section}
                  </p>
                  <h1 className="section-title mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
                    {page.title}
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{page.description}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link to="/profile">
                    <Button variant="secondary">Profile</Button>
                  </Link>
                  <Link to="/change-password">
                    <Button variant="ghost">Change password</Button>
                  </Link>
                  <Badge tone="green">{user?.role}</Badge>
                  <Badge tone="blue">{user?.fullName}</Badge>
                </div>
              </div>
            </div>
          ) : null}

          <main className="min-w-0 space-y-4">
            <Outlet />
            <Footer compact />
          </main>
        </div>
      </div>
    </div>
  );
}
