import { Link } from "react-router-dom";
import { GraduationCap, Users, School, IndianRupee, CalendarCheck, CalendarOff, Wallet, BookOpen } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { Async, Stat, Avatar, Empty } from "../../components/ui";
import { formatDate, inr } from "../../utils/validators";

export default function AdminDashboard() {
  const q = useApi("/dashboard/admin");
  return (
    <Async q={q}>{({ stats, perClass, recentStudents, notices }) => {
      const max = Math.max(1, ...perClass.map((c) => c.count));
      const att = stats.todayAttendance;
      return (
        <div className="stack">
          <div className="welcome-banner"><div><span>OVERVIEW</span><h2>Welcome to CampusFlow 👋</h2><p>Here is what is happening in your school today.</p></div>
            <div className="row" style={{ zIndex: 1 }}><Link to="/admin/students/new" className="btn btn-white">+ Register student</Link><Link to="/admin/teachers/new" className="btn btn-white">+ Register teacher</Link></div></div>
          <div className="stats-grid">
            <Stat icon={GraduationCap} label="Students" value={stats.students} note="Active students" />
            <Stat icon={Users} label="Teachers" value={stats.teachers} note="Active teachers" tone="green" />
            <Stat icon={School} label="Classes" value={stats.classrooms} note={`${stats.subjects} subjects`} tone="purple" />
            <Stat icon={CalendarOff} label="Leave requests" value={stats.pendingLeaves} note="Waiting for approval" tone="orange" />
          </div>
          <div className="stats-grid">
            <Stat icon={CalendarCheck} label="Today's attendance" value={att.percent === null ? "—" : `${att.percent}%`} note={att.marked ? `${att.marked} class(es) marked` : "Not marked yet"} tone="green" />
            <Stat icon={IndianRupee} label="Fees pending" value={inr(stats.pendingFeeAmount)} note={`${stats.pendingFeeCount} records`} tone="orange" />
            <Stat icon={Wallet} label="Collected this month" value={inr(stats.collectedThisMonth)} note="Paid fees" />
            <Stat icon={BookOpen} label="Subjects" value={stats.subjects} note="Across all classes" tone="purple" />
          </div>
          <div className="grid-2">
            <section className="panel"><div className="panel-heading"><div><h3>Students per class</h3><p>Active students</p></div></div>
              <div style={{ display: "grid", gap: 8 }}>{perClass.map((c) => (
                <div key={c.classNo} className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                  <small style={{ width: 52, color: "#8791a5" }}>Class {c.classNo}</small>
                  <div className="progress" style={{ flex: 1 }}><i style={{ width: `${(c.count / max) * 100}%`, background: "#526bea" }} /></div>
                  <b style={{ width: 28, fontSize: 11 }}>{c.count}</b></div>))}</div></section>
            <div className="stack">
              <section className="panel"><div className="panel-heading"><div><h3>Recently registered</h3></div><Link to="/admin/students" className="text-link">View all →</Link></div>
                {recentStudents.length ? <div style={{ display: "grid", gap: 10 }}>{recentStudents.map((s) => (
                  <Link key={s._id} to={`/admin/students/${s._id}`} className="student-card"><Avatar person={s} size={40} />
                    <div><b>{s.name}</b><span>{s.userId} · Class {s.classNo}-{s.section}</span></div></Link>))}</div> : <Empty title="No students yet" />}</section>
              <section className="panel"><div className="panel-heading"><div><h3>Latest notices</h3></div><Link to="/admin/notices" className="text-link">Manage →</Link></div>
                {notices.length ? <div style={{ display: "grid", gap: 10 }}>{notices.map((n) => <div key={n._id} className="notice-card"><h4>{n.title}</h4><small>{formatDate(n.createdAt)}</small></div>)}</div> : <Empty title="No notices" />}</section>
            </div>
          </div>
        </div>
      );
    }}</Async>
  );
}
