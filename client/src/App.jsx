import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import { useAuth } from "./context/useAuth.jsx";
import { LoadingBlock } from "./components/ui.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import UsersPage from "./pages/UsersPage.jsx";
import UserDetailsPage from "./pages/UserDetailsPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import ChangePasswordPage from "./pages/ChangePasswordPage.jsx";
import StudentsPage from "./pages/iepStudent/StudentsPage.jsx";
import StudentDetailsPage from "./pages/iepStudent/StudentDetailsPage.jsx";
import IEPPlansPage from "./pages/iepPlan/IEPPlansPage.jsx";
import IEPPlanCreatePage from "./pages/iepPlan/IEPPlanCreatePage.jsx";
import IEPPlanDetailPage from "./pages/iepPlan/IEPPlanDetailPage.jsx";
import IEPPlanEditPage from "./pages/iepPlan/IEPPlanEditPage.jsx";
import IEPPlanProgressPage from "./pages/iepPlan/IEPPlanProgressPage.jsx";
import ActivitiesPage from "./pages/iepActivity/ActivitiesPage.jsx";
import ActivityCreatePage from "./pages/iepActivity/ActivityCreatePage.jsx";
import ActivityDetailPage from "./pages/iepActivity/ActivityDetailPage.jsx";
import ActivityEditPage from "./pages/iepActivity/ActivityEditPage.jsx";
import AssignmentsPage from "./pages/iepStudentActivity/AssignmentsPage.jsx";
import StudentActivityDetailPage from "./pages/iepStudentActivity/StudentActivityDetailPage.jsx";
import MeetingListPage from "./pages/iepmeeting/MeetingListPage.jsx";
import MeetingCreatePage from "./pages/iepmeeting/MeetingCreatePage.jsx";
import MeetingEditPage from "./pages/iepmeeting/MeetingEditPage.jsx";
import PaymentsPage from "./pages/iepStudent/PaymentsPage.jsx";
import PaymentCancelPage from "./pages/iepStudent/PaymentCancelPage.jsx";
import PaymentSuccessPage from "./pages/iepStudent/PaymentSuccessPage.jsx";

function RequireAuth({ children }) {
  const { isAuthenticated, booting } = useAuth();

  if (booting) {
    return (
      <div className="p-4 md:p-6">
        <LoadingBlock text="Loading your workspace..." />
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function HomeEntry() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <HomePage />;
}

function AuthAwareRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/dashboard" : "/"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeEntry />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route
        path="/"
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route
          path="users"
          element={
            <RequireRole roles={["ADMIN"]}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route
          path="users/:id"
          element={
            <RequireRole roles={["ADMIN"]}>
              <UserDetailsPage />
            </RequireRole>
          }
        />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentDetailsPage />} />
        <Route
          path="iep-plans"
          element={
            <RequireRole roles={["TEACHER", "ADMIN", "PARENT"]}>
              <IEPPlansPage />
            </RequireRole>
          }
        />
        <Route
          path="iep-plans/create"
          element={
            <RequireRole roles={["TEACHER"]}>
              <IEPPlanCreatePage />
            </RequireRole>
          }
        />
        <Route
          path="iep-plans/:id"
          element={
            <RequireRole roles={["TEACHER", "ADMIN", "PARENT"]}>
              <IEPPlanDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="iep-plans/:id/progress"
          element={
            <RequireRole roles={["TEACHER", "ADMIN", "PARENT"]}>
              <IEPPlanProgressPage />
            </RequireRole>
          }
        />
        <Route
          path="iep-plans/:id/edit"
          element={
            <RequireRole roles={["TEACHER"]}>
              <IEPPlanEditPage />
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
        <Route
          path="activities/new"
          element={
            <RequireRole roles={["TEACHER"]}>
              <ActivityCreatePage />
            </RequireRole>
          }
        />
        <Route
          path="activities/:id"
          element={
            <RequireRole roles={["TEACHER", "ADMIN"]}>
              <ActivityDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="activities/:id/edit"
          element={
            <RequireRole roles={["TEACHER"]}>
              <ActivityEditPage />
            </RequireRole>
          }
        />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="assignments/:id" element={<StudentActivityDetailPage />} />
        <Route path="meetings" element={<MeetingListPage />} />
        <Route
          path="meetings/new"
          element={
            <RequireRole roles={["ADMIN", "TEACHER"]}>
              <MeetingCreatePage />
            </RequireRole>
          }
        />
        <Route
          path="meetings/:id/edit"
          element={
            <RequireRole roles={["ADMIN", "TEACHER"]}>
              <MeetingEditPage />
            </RequireRole>
          }
        />
        <Route
          path="payments"
          element={
            <RequireRole roles={["PARENT"]}>
              <PaymentsPage />
            </RequireRole>
          }
        />
        <Route
          path="payment-success"
          element={
            <RequireRole roles={["PARENT"]}>
              <PaymentSuccessPage />
            </RequireRole>
          }
        />
        <Route
          path="payment-cancel"
          element={
            <RequireRole roles={["PARENT"]}>
              <PaymentCancelPage />
            </RequireRole>
          }
        />
      </Route>

      <Route path="*" element={<AuthAwareRedirect />} />
    </Routes>
  );
}
