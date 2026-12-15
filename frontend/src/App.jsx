import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import Loader from "./components/common/Loader";
import AdminLayout from "./layouts/AdminLayout";
import PortalLayout from "./layouts/PortalLayout";
import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import AddStudent from "./pages/AddStudent";
import StudentProfile from "./pages/StudentProfile";
import Courses from "./pages/Courses";
import RoleDashboard from "./pages/RoleDashboard";
import NotFound from "./pages/NotFound";
import { homePath, loginPath } from "./utils/roleRoutes";

// Sirf us role ko andar aane do, baaki ko unke apne portal par bhejo
function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loader fullScreen text="Checking session..." />;
  if (!user) return <Navigate to={loginPath(role)} replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (user.role !== role) return <Navigate to={homePath(user.role)} replace />;
  return children;
}

// Login page: agar pehle se login hai to seedha dashboard par bhejo
function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loader fullScreen text="Checking session..." />;
  if (user) return <Navigate to={user.mustChangePassword ? "/change-password" : homePath(user.role)} replace />;
  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loader fullScreen text="Loading..." />;
  return <Navigate to={user ? homePath(user.role) : "/login"} replace />;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Login pages */}
      <Route path="/login" element={<GuestRoute><Login portal="campus" /></GuestRoute>} />
      <Route path="/change-password" element={user ? <ChangePassword /> : <Navigate to="/login" replace />} />

      {/* Admin: /admin = login, baaki sab /admin/... protected */}
      <Route path="/admin">
        <Route index element={<GuestRoute><Login portal="admin" /></GuestRoute>} />
        <Route element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="students/add" element={<AddStudent />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="students/:id/edit" element={<AddStudent />} />
          <Route path="courses" element={<Courses />} />
        </Route>
      </Route>

      {/* Teacher */}
      <Route path="/teacher" element={<ProtectedRoute role="teacher"><PortalLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<RoleDashboard />} />
      </Route>

      {/* Student */}
      <Route path="/student" element={<ProtectedRoute role="student"><PortalLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<RoleDashboard />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
