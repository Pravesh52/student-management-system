import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import Loader from "./components/common/Loader";
import AppLayout from "./layouts/AppLayout";
import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import NotFound from "./pages/NotFound";
import { homePath, loginPath } from "./utils/roleRoutes";

// shared
import Notices from "./pages/shared/Notices";
import Leaves from "./pages/shared/Leaves";
import MyProfile from "./pages/shared/MyProfile";
import AttendanceManage from "./pages/shared/AttendanceManage";
// admin
import AdminDashboard from "./pages/admin/AdminDashboard";
import PeopleList from "./pages/admin/PeopleList";
import PersonForm from "./pages/admin/PersonForm";
import PersonDetail from "./pages/admin/PersonDetail";
import Classes from "./pages/admin/Classes";
import Fees from "./pages/admin/Fees";
import IdCards from "./pages/admin/IdCards";
// teacher
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import Homework from "./pages/teacher/Homework";
import Notes from "./pages/teacher/Notes";
import Marks from "./pages/teacher/Marks";
// student
import StudentDashboard from "./pages/student/StudentDashboard";
import MyAttendance from "./pages/student/MyAttendance";
import MyHomework from "./pages/student/MyHomework";
import StudyMaterial from "./pages/student/StudyMaterial";
import Results from "./pages/student/Results";
import MyFees from "./pages/student/MyFees";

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

const Layout = ({ role }) => <ProtectedRoute role={role}><AppLayout /></ProtectedRoute>;

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<GuestRoute><Login portal="campus" /></GuestRoute>} />
      <Route path="/change-password" element={user ? <ChangePassword /> : <Navigate to="/login" replace />} />

      {/* Admin: /admin = login page, baaki sab /admin/... protected */}
      <Route path="/admin">
        <Route index element={<GuestRoute><Login portal="admin" /></GuestRoute>} />
        <Route element={<Layout role="admin" />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="students" element={<PeopleList type="student" />} />
          <Route path="students/new" element={<PersonForm type="student" />} />
          <Route path="students/:id" element={<PersonDetail type="student" />} />
          <Route path="students/:id/edit" element={<PersonForm type="student" />} />
          <Route path="teachers" element={<PeopleList type="teacher" />} />
          <Route path="teachers/new" element={<PersonForm type="teacher" />} />
          <Route path="teachers/:id" element={<PersonDetail type="teacher" />} />
          <Route path="teachers/:id/edit" element={<PersonForm type="teacher" />} />
          <Route path="classes" element={<Classes />} />
          <Route path="attendance" element={<AttendanceManage />} />
          <Route path="fees" element={<Fees />} />
          <Route path="notices" element={<Notices />} />
          <Route path="leaves" element={<Leaves />} />
          <Route path="id-cards" element={<IdCards />} />
        </Route>
      </Route>

      {/* Teacher */}
      <Route path="/teacher" element={<Layout role="teacher" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<TeacherDashboard />} />
        <Route path="profile" element={<MyProfile />} />
        <Route path="attendance" element={<AttendanceManage />} />
        <Route path="homework" element={<Homework />} />
        <Route path="notes" element={<Notes />} />
        <Route path="marks" element={<Marks />} />
        <Route path="notices" element={<Notices />} />
        <Route path="leaves" element={<Leaves />} />
      </Route>

      {/* Student */}
      <Route path="/student" element={<Layout role="student" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="profile" element={<MyProfile />} />
        <Route path="attendance" element={<MyAttendance />} />
        <Route path="homework" element={<MyHomework />} />
        <Route path="notes" element={<StudyMaterial />} />
        <Route path="results" element={<Results />} />
        <Route path="fees" element={<MyFees />} />
        <Route path="leaves" element={<Leaves />} />
        <Route path="notices" element={<Notices />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
