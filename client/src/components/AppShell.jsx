import { Outlet, useLocation } from "react-router-dom";
import Footer from "./Footer.jsx";
import AppTopNavbar from "./AppTopNavbar.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { getPageDetails, APP_NAV_BY_ROLE } from "../lib/appMeta.js";
import adminDashboardImage from "../images/adminDashboard.jpg";
import parentDashboardImage from "../images/parentDashboard.jpg";
import teacherDashboardImage from "../images/teacherDashboard.png";

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const page = getPageDetails(location.pathname);
  const navItems = APP_NAV_BY_ROLE[user?.role] || [];
  const workspaceBackground =
    user?.role === "TEACHER"
      ? teacherDashboardImage
      : user?.role === "ADMIN"
        ? adminDashboardImage
        : user?.role === "PARENT"
          ? parentDashboardImage
          : null;
  const hasWorkspaceBackground = Boolean(workspaceBackground);

  return (
    <div className="app-grid min-h-screen">
      <AppTopNavbar key={location.pathname} user={user} page={page} navItems={navItems} logout={logout} />

      <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 pb-8 pt-6 sm:px-6 lg:px-8 xl:px-10">
        <div
          className={
            hasWorkspaceBackground
              ? "relative overflow-hidden rounded-[36px] border border-[color:var(--line)] bg-white/56 px-4 py-5 shadow-[0_18px_40px_rgba(108,138,228,0.08)] sm:px-5 lg:px-6"
              : "fade-up min-w-0 space-y-6"
          }
        >
          {hasWorkspaceBackground ? (
            <>
              <div
                className="absolute inset-0 bg-cover bg-center opacity-22"
                style={{ backgroundImage: `url(${workspaceBackground})` }}
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 bg-[linear-gradient(180deg,rgba(249,250,251,0.76),rgba(249,250,251,0.9))]"
                aria-hidden="true"
              />
            </>
          ) : null}

          <div className={hasWorkspaceBackground ? "relative fade-up min-w-0 space-y-6" : undefined}>
            <Outlet />
            <Footer compact />
          </div>
        </div>
      </main>
    </div>
  );
}
