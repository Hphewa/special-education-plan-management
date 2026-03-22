import { Route, Routes } from 'react-router-dom';
import PageLayout from '../components/layout/PageLayout';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import LoginPage from '../pages/auth/LoginPage';
import ActivitiesPage from '../pages/activities/ActivitiesPage';
import DashboardPage from '../pages/dashboard/DashboardPage';
import IEPDetailsPage from '../pages/iep/IEPDetailsPage';
import IEPListPage from '../pages/iep/IEPListPage';
import NotFoundPage from '../pages/not-found/NotFoundPage';
import PaymentsPage from '../pages/payments/PaymentsPage';
import ReviewsPage from '../pages/reviews/ReviewsPage';
import StudentDetailsPage from '../pages/students/StudentDetailsPage';
import StudentsPage from '../pages/students/StudentsPage';
import ProtectedRoute from './ProtectedRoute';
import { routePaths } from './routePaths';

function AppRouter() {
  return (
    <Routes>
      <Route path={routePaths.login} element={<LoginPage />} />
      <Route path={routePaths.forgotPassword} element={<ForgotPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route
          path={routePaths.dashboard}
          element={
            <PageLayout>
              <DashboardPage />
            </PageLayout>
          }
        />
        <Route
          path={routePaths.students}
          element={
            <PageLayout>
              <StudentsPage />
            </PageLayout>
          }
        />
        <Route
          path={routePaths.studentDetails}
          element={
            <PageLayout>
              <StudentDetailsPage />
            </PageLayout>
          }
        />
        <Route
          path={routePaths.iep}
          element={
            <PageLayout>
              <IEPListPage />
            </PageLayout>
          }
        />
        <Route
          path={routePaths.iepDetails}
          element={
            <PageLayout>
              <IEPDetailsPage />
            </PageLayout>
          }
        />
        <Route
          path={routePaths.activities}
          element={
            <PageLayout>
              <ActivitiesPage />
            </PageLayout>
          }
        />
        <Route
          path={routePaths.reviews}
          element={
            <PageLayout>
              <ReviewsPage />
            </PageLayout>
          }
        />
        <Route
          path={routePaths.payments}
          element={
            <PageLayout>
              <PaymentsPage />
            </PageLayout>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRouter;
