import { Link } from "react-router-dom";
import { BookOpen, School, ClipboardList, CalendarOff, CheckCircle2 } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { Async, Stat, Badge, Empty } from "../../components/ui";
import { useAuth } from "../../hooks/useAuth";
import { formatDate } from "../../utils/validators";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const q = useApi("/dashboard/teacher");
  return (
    <Async q={q}>{(d) => (
      <div className="stack">
        <div className="welcome-banner"><div><span>TEACHER PORTAL</span><h2>Welcome, {user.name} 👋</h2><p>{user.userId}</p></div></div>
        {!d.profileComplete && <div className="warn-box">Your profile is incomplete (missing: {d.missingFields.join(", ")}). <Link to="/teacher/profile" style={{ color: "#4f6bed", fontWeight: 700 }}>Complete it</Link> to get your ID card.</div>}
        <div className="stats-grid">
          <Stat icon={School} label="Class teacher of" value={d.stats.classTeacherOf} note="Classes" tone="purple" />
          <Stat icon={BookOpen} label="My subjects" value={d.stats.subjects} note="Assigned to me" />
          <Stat icon={ClipboardList} label="To grade" value={d.stats.toGrade} note={`${d.stats.homework} homework given`} tone="orange" />
          <Stat icon={CalendarOff} label="Leave requests" value={d.stats.pendingLeaves} note="Pending in my class" tone="green" />
        </div>
        <div className="grid-2">
          <section className="panel"><div className="panel-heading"><div><h3>My class (attendance)</h3><p>Today's attendance status</p></div></div>
            {d.classTeacherOf.length ? <div style={{ display: "grid", gap: 10 }}>{d.classTeacherOf.map((r) => (
              <div key={r._id} className="sub-item"><b>Class {r.classNo}-{r.section}</b>
                {r.attendanceMarkedToday ? <Badge tone="ok"><CheckCircle2 size={11} style={{ verticalAlign: -1 }} /> Marked today</Badge> : <Link className="btn btn-primary" to="/teacher/attendance">Mark attendance</Link>}</div>))}</div>
              : <Empty title="Not a class teacher" text="Admin can assign you a class." />}</section>
          <section className="panel"><div className="panel-heading"><div><h3>My subjects</h3></div></div>
            {d.subjects.length ? <div className="row">{d.subjects.map((s) => <Badge key={s._id} tone="ok">{s.name} · Class {s.classNo}</Badge>)}</div> : <Empty title="No subjects assigned" />}</section>
        </div>
        <section className="panel"><div className="panel-heading"><div><h3>Latest notices</h3></div><Link className="text-link" to="/teacher/notices">View all →</Link></div>
          {d.notices.length ? <div style={{ display: "grid", gap: 10 }}>{d.notices.map((n) => <div key={n._id} className="notice-card"><h4>{n.title}</h4><p>{n.message}</p><small>{formatDate(n.createdAt)}</small></div>)}</div> : <Empty title="No notices" />}</section>
      </div>
    )}</Async>
  );
}
