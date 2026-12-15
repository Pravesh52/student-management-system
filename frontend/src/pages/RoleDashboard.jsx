import { useAuth } from "../hooks/useAuth";

const COPY = {
  student: "Your attendance, homework, results, fees and ID card will appear here.",
  teacher: "Your classes, attendance, homework, marks entry and ID card will appear here.",
};

// Temporary dashboard — Student/Teacher ke asli features aage steps me aayenge
export default function RoleDashboard() {
  const { user } = useAuth();
  return (
    <div className="dashboard-content">
      <div className="welcome-banner">
        <div>
          <span>{user.role.toUpperCase()} PORTAL</span>
          <h2>Welcome, {user.name} 👋</h2>
          <p>ID: {user.userId}</p>
        </div>
      </div>
      <section className="panel">
        <div className="empty-state compact-empty">
          <h3>Dashboard coming soon</h3>
          <p>{COPY[user.role]}</p>
        </div>
      </section>
    </div>
  );
}
