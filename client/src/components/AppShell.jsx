import { Outlet, useLocation } from "react-router-dom";
import Footer from "./Footer.jsx";
import AppTopNavbar from "./AppTopNavbar.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { getPageDetails, APP_NAV_BY_ROLE } from "../lib/appMeta.js";

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const page = getPageDetails(location.pathname);
  const navItems = APP_NAV_BY_ROLE[user?.role] || [];

  return (
    <div className="app-grid min-h-screen">
      <AppTopNavbar key={location.pathname} user={user} page={page} navItems={navItems} logout={logout} />

      <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 pb-8 pt-6 sm:px-6 lg:px-8 xl:px-10">
        <div className="fade-up min-w-0 space-y-6">
          <Outlet />
          <Footer compact />
        </div>
      </main>
    </div>
  );
}
