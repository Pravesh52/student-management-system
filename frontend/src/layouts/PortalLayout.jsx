import { Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import { LayoutDashboard } from "lucide-react";
import Sidebar from "../components/common/Sidebar";
import Navbar from "../components/common/Navbar";
import { useAuth } from "../hooks/useAuth";

// Student aur Teacher ke liye common layout (menu aage steps me badhega)
export default function PortalLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const links = [{ to: `/${user.role}/dashboard`, label: "Dashboard", icon: LayoutDashboard }];
  const title = location.pathname.endsWith("dashboard") ? "Dashboard" : "CampusFlow";

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} links={links} />
      <div className="main-area">
        <Navbar onMenuClick={() => setMenuOpen(true)} />
        <main className="page-content">
          <div className="page-heading"><div>
            <p className="eyebrow">CAMPUSFLOW / {user.role.toUpperCase()}</p><h1>{title}</h1>
          </div></div>
          <Outlet />
        </main>
        <footer className="footer">© {new Date().getFullYear()} CampusFlow.</footer>
      </div>
    </div>
  );
}
