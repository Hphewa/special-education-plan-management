import AppShell from "../../../components/layout/AppShell";
import { useAuth } from "../../../hooks/useAuth";
import AdminDashboardPage from "./AdminDashboardPage";
import TeacherDashboardPage from "./TeacherDashboardPage";
import ParentDashboardPage from "./ParentDashboardPage";

function RoleDashboardPage() {
  const { user } = useAuth();

  const content = {
    ADMIN: <AdminDashboardPage />,
    TEACHER: <TeacherDashboardPage />,
    PARENT: <ParentDashboardPage />,
  };

  return <AppShell>{content[user?.role] || <ParentDashboardPage />}</AppShell>;
}

export default RoleDashboardPage;
