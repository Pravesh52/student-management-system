import { Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard, GraduationCap, Users, School, CalendarCheck, IndianRupee, Megaphone,
  CalendarOff, IdCard, BookOpen, ClipboardList, FileText, UserRound, Award
} from "lucide-react";
import Sidebar from "../components/common/Sidebar";
import Navbar from "../components/common/Navbar";
import { useAuth } from "../hooks/useAuth";

const mk = (base, items) => items.map(([path, label, icon]) => ({ to: `/${base}/${path}`, label, icon }));

export const NAV = {
  admin: mk("admin", [
    ["dashboard", "Dashboard", LayoutDashboard], ["students", "Students", GraduationCap], ["teachers", "Teachers", Users],
    ["classes", "Classes & Subjects", School], ["attendance", "Attendance", CalendarCheck], ["fees", "Fees", IndianRupee],
    ["notices", "Notices", Megaphone], ["leaves", "Leave Requests", CalendarOff], ["id-cards", "ID Cards", IdCard],
  ]),
  teacher: mk("teacher", [
    ["dashboard", "Dashboard", LayoutDashboard], ["profile", "My Profile & ID", UserRound], ["attendance", "Attendance", CalendarCheck],
    ["homework", "Homework", ClipboardList], ["notes", "Notes & Videos", BookOpen], ["marks", "Marks Entry", Award],
    ["notices", "Notices", Megaphone], ["leaves", "Student Leaves", CalendarOff],
  ]),
  student: mk("student", [
    ["dashboard", "Dashboard", LayoutDashboard], ["profile", "My Profile & ID", UserRound], ["attendance", "My Attendance", CalendarCheck],
    ["homework", "Homework", ClipboardList], ["notes", "Study Material", BookOpen], ["results", "Results", Award],
    ["fees", "Fees", IndianRupee], ["leaves", "Leave", CalendarOff], ["notices", "Notices", FileText],
  ]),
};

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const { pathname } = useLocation();
  const links = NAV[user.role];
  const title = links.find((l) => pathname.startsWith(l.to))?.label || "CampusFlow";

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} links={links} caption={`${user.role.toUpperCase()} PANEL`} />
      <div className="main-area">
        <Navbar onMenuClick={() => setMenuOpen(true)} />
        <main className="page-content">
          <div className="page-heading"><div><p className="eyebrow">CAMPUSFLOW / {user.role.toUpperCase()}</p><h1>{title}</h1></div></div>
          <Outlet />
        </main>
        <footer className="footer">© {new Date().getFullYear()} CampusFlow. School Management System.</footer>
      </div>
    </div>
  );
}
