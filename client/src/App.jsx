import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute";

import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ChangePassword from "./pages/ChangePassword";

import AdminUsers from "./pages/AdminUsers";
import AdminStudents from "./pages/AdminStudents";
import TeacherStudents from "./pages/TeacherStudents";
import ParentStudents from "./pages/ParentStudents";
import MeetingsList from "./pages/MeetingsList";
import MeetingCreate from "./pages/MeetingCreate";
import MeetingDetails from "./pages/MeetingDetails";


function Unauthorized() {
  return <div className="p-8">Unauthorized</div>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route
        path="/change-password"
        element={
          <ProtectedRoute roles={["ADMIN", "TEACHER", "PARENT"]}>
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute roles={["ADMIN"]}>
            <AdminUsers />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/students"
        element={
          <ProtectedRoute roles={["ADMIN"]}>
            <AdminStudents />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher/students"
        element={
          <ProtectedRoute roles={["TEACHER"]}>
            <TeacherStudents />
          </ProtectedRoute>
        }
      />

      <Route
        path="/parent/students"
        element={
          <ProtectedRoute roles={["PARENT"]}>
            <ParentStudents />
          </ProtectedRoute>
        }
      />
      <Route
  path="/meetings"
  element={
    <ProtectedRoute roles={["ADMIN", "TEACHER", "PARENT"]}>
      <MeetingsList />
    </ProtectedRoute>
  }
/>

<Route
  path="/meetings/new"
  element={
    <ProtectedRoute roles={["ADMIN", "TEACHER"]}>
      <MeetingCreate />
    </ProtectedRoute>
  }
/>

<Route
  path="/meetings/:id"
  element={
    <ProtectedRoute roles={["ADMIN", "TEACHER", "PARENT"]}>
      <MeetingDetails />
    </ProtectedRoute>
  }
/>


      <Route path="*" element={<Login />} />
    </Routes>
  );
}
