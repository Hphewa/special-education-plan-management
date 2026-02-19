import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const doLogout = () => {
    logout();
    nav("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <p className="font-semibold">Special Education Plan Management</p>
            <p className="text-xs text-slate-500">
              {user?.fullName} • {user?.role} • {user?.username}
            </p>
          </div>

          <div className="flex gap-3">
            <Link className="text-sm text-blue-600" to="/change-password">
              Change Password
            </Link>
            <button
              onClick={doLogout}
              className="text-sm bg-slate-900 text-white px-3 py-1.5 rounded"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-12 gap-6">
        <aside className="col-span-12 md:col-span-3">
          <div className="bg-white rounded-xl border p-4 space-y-2">
            {user?.role === "ADMIN" && (
              <>
                <Link className="block text-sm hover:text-blue-600" to="/admin/users">
                  Manage Users
                </Link>
                <Link className="block text-sm hover:text-blue-600" to="/admin/students">
                  Manage Students
                </Link>

                <Link className="block text-sm hover:text-blue-600" to="/meetings">
                  Meetings
                </Link>
                <Link className="block text-sm hover:text-blue-600" to="/meetings/new">
                  Create Meeting
                </Link>
              </>
            )}

            {user?.role === "TEACHER" && (
              <>
                <Link className="block text-sm hover:text-blue-600" to="/teacher/students">
                  My Students
                </Link>

                <Link className="block text-sm hover:text-blue-600" to="/meetings">
                  Meetings
                </Link>
                <Link className="block text-sm hover:text-blue-600" to="/meetings/new">
                  Create Meeting
                </Link>
              </>
            )}

            {user?.role === "PARENT" && (
              <>
                <Link className="block text-sm hover:text-blue-600" to="/parent/students">
                  My Child
                </Link>

                {/* <Link className="block text-sm hover:text-blue-600" to="/meetings">
                  Meetings
                </Link> */}
              </>
            )}
          </div>
        </aside>

        <main className="col-span-12 md:col-span-9">{children}</main>
      </div>
    </div>
  );
}
