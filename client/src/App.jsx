import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import { useAuth } from "./context/useAuth.jsx";
import { Card } from "./components/ui.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import UsersPage from "./pages/UsersPage.jsx";
import StudentsPage from "./pages/iepPlan/StudentsPage.jsx";
import IEPPlansPage from "./pages/iepPlan/IEPPlansPage.jsx";
import IEPPlanCreatePage from "./pages/iepPlan/IEPPlanCreatePage.jsx";
import IEPPlanDetailPage from "./pages/iepPlan/IEPPlanDetailPage.jsx";
import IEPPlanEditPage from "./pages/iepPlan/IEPPlanEditPage.jsx";
import ActivitiesPage from "./pages/iepActivity/ActivitiesPage.jsx";
import ActivityCreatePage from "./pages/iepActivity/ActivityCreatePage.jsx";
import ActivityDetailPage from "./pages/iepActivity/ActivityDetailPage.jsx";
import ActivityEditPage from "./pages/iepActivity/ActivityEditPage.jsx";
import AssignmentsPage from "./pages/iepStudentActivity/AssignmentsPage.jsx";
import StudentActivityDetailPage from "./pages/iepStudentActivity/StudentActivityDetailPage.jsx";
import MeetingsPage from "./pages/iepActivity/MeetingsPage.jsx";
import PaymentsPage from "./pages/iepStudent/PaymentsPage.jsx";

function RequireAuth({ children }) {
  const { isAuthenticated, booting } = useAuth();
  if (booting) return <div className="p-8"><Card>Loading session...</Card></div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/activities/new"
        element={
          <RequireAuth>
            <RequireRole roles={["TEACHER"]}>
              <ActivityCreatePage />
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/activities/:id"
        element={
          <RequireAuth>
            <RequireRole roles={["TEACHER", "ADMIN"]}>
              <ActivityDetailPage />
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/activities/:id/edit"
        element={
          <RequireAuth>
            <RequireRole roles={["TEACHER"]}>
              <ActivityEditPage />
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/iep-plans/create"
        element={
          <RequireAuth>
            <RequireRole roles={["TEACHER"]}>
              <IEPPlanCreatePage />
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/iep-plans/:id"
        element={
          <RequireAuth>
            <RequireRole roles={["TEACHER", "ADMIN", "PARENT"]}>
              <IEPPlanDetailPage />
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/iep-plans/:id/edit"
        element={
          <RequireAuth>
            <RequireRole roles={["TEACHER"]}>
              <IEPPlanEditPage />
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route
          path="users"
          element={
            <RequireRole roles={["ADMIN"]}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route path="students" element={<StudentsPage />} />
        <Route
          path="iep-plans"
          element={
            <RequireRole roles={["TEACHER", "ADMIN", "PARENT"]}>
              <IEPPlansPage />
            </RequireRole>
          }
        />
        <Route
          path="activities"
          element={
            <RequireRole roles={["TEACHER", "ADMIN"]}>
              <ActivitiesPage />
            </RequireRole>
          }
        />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="assignments/:id" element={<StudentActivityDetailPage />} />
        <Route path="meetings" element={<MeetingsPage />} />
        <Route
          path="payments"
          element={
            <RequireRole roles={["PARENT"]}>
              <PaymentsPage />
            </RequireRole>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
