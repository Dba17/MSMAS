import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import RegisterStudent from "./pages/RegisterStudent.jsx";
import Layout from "./components/Layout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Students from "./pages/Students.jsx";
import Departments from "./pages/Departments.jsx";
import Subjects from "./pages/Subjects.jsx";
import Teachers from "./pages/Teachers.jsx";
import Classes from "./pages/Classes.jsx";
import Enrollments from "./pages/Enrollments.jsx";
import Marks from "./pages/Marks.jsx";
import Report from "./pages/Report.jsx";
import ClassAssignments from "./pages/ClassAssignments.jsx";

const PrivateRoute = ({ children }) => {
  return localStorage.getItem("token") ? (
    children
  ) : (
    <Navigate to="/login" replace />
  );
};

const RoleRoute = ({ allowedRoles, children }) => {
  const role = localStorage.getItem("role");

  if (!localStorage.getItem("token")) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const PublicRoute = ({ children }) => {
  return localStorage.getItem("token") ? (
    <Navigate to="/" replace />
  ) : (
    children
  );
};

export default function App() {
  return (
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route path="/register" element={<Register />} />
        <Route path="/register-student" element={<RegisterStudent />} />

        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Dashboard />} />

          <Route
            path="students"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <Students />
              </RoleRoute>
            }
          />

          <Route
            path="departments"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <Departments />
              </RoleRoute>
            }
          />

          <Route
            path="subjects"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <Subjects />
              </RoleRoute>
            }
          />

          <Route
            path="teachers"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <Teachers />
              </RoleRoute>
            }
          />

          <Route
            path="classes"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <Classes />
              </RoleRoute>
            }
          />

          <Route
            path="enrollments"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <Enrollments />
              </RoleRoute>
            }
          />

          <Route
            path="class-assignments"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <ClassAssignments />
              </RoleRoute>
            }
          />

          <Route
            path="marks"
            element={
              <RoleRoute allowedRoles={["admin", "teacher"]}>
                <Marks />
              </RoleRoute>
            }
          />

          <Route
            path="report"
            element={
              <RoleRoute allowedRoles={["admin", "teacher"]}>
                <Report />
              </RoleRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
