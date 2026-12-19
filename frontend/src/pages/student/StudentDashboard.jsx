import { Link } from "react-router-dom";
import { CalendarCheck, ClipboardList, IndianRupee, Award } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { Async, Stat, Empty, Badge } from "../../components/ui";
import { formatDate, inr, isOverdue } from "../../utils/validators";

export default function StudentDashboard() {
  const q = useApi("/dashboard/student");
  return (
    <Async q={q}>{({ student: s, stats, upcomingHomework, nextFee, latestResult, notices }) => (
      <div className="stack">
        <div className="welcome-banner"><div><span>STUDENT PORTAL</span><h2>Hello, {s.name} 👋</h2><p>{s.userId} · Class {s.classNo}-{s.section}</p></div></div>
        {!s.profileComplete && <div className="warn-box">Your profile is incomplete (missing: {s.missingFields.join(", ")}). <Link to="/student/profile" style={{ color: "#4f6bed", fontWeight: 700 }}>Complete it</Link> to get your ID card.</div>}
        <div className="stats-grid">
          <Stat icon={CalendarCheck} label="Attendance" value={stats.attendancePercent === null ? "—" : `${stats.attendancePercent}%`} note={`${stats.attendanceDays} days recorded`} tone="green" />
          <Stat icon={ClipboardList} label="Pending homework" value={stats.pendingHomework} note="Not yet submitted" tone="orange" />
          <Stat icon={IndianRupee} label="Fee due" value={inr(stats.feeDue)} note={`${stats.feeDueCount} unpaid fee(s)`} tone="purple" />
          <Stat icon={Award} label="Latest result" value={latestResult ? `${latestResult.percent}%` : "—"} note={latestResult ? `${latestResult.exam} · Grade ${latestResult.grade}` : "No result yet"} />
        </div>
        {stats.attendancePercent !== null && stats.attendancePercent < 75 && <div className="warn-box">Your attendance is below 75%. Please attend classes regularly.</div>}
        <div className="grid-2">
          <section className="panel"><div className="panel-heading"><div><h3>Homework to submit</h3></div><Link className="text-link" to="/student/homework">View all →</Link></div>
            {upcomingHomework.length ? <div style={{ display: "grid", gap: 10 }}>{upcomingHomework.map((h) => (
              <div key={h._id} className="sub-item"><div><b style={{ fontSize: 12 }}>{h.title}</b><div className="muted" style={{ margin: "3px 0 0" }}>{h.subject}</div></div>
                {isOverdue(h.dueDate) ? <Badge tone="bad">Overdue · {formatDate(h.dueDate)}</Badge> : <Badge tone="warn">Due {formatDate(h.dueDate)}</Badge>}</div>))}</div> : <Empty title="All caught up 🎉" />}</section>
          <section className="panel"><div className="panel-heading"><div><h3>Next fee due</h3></div><Link className="text-link" to="/student/fees">Fees →</Link></div>
            {nextFee ? <div className="sub-item"><div><b style={{ fontSize: 13 }}>{nextFee.title}</b><div className="muted" style={{ margin: "3px 0 0" }}>Due {formatDate(nextFee.dueDate)}{nextFee.paid > 0 && ` · paid ${inr(nextFee.paid)} of ${inr(nextFee.amount)}`}</div></div><b style={{ fontSize: 16 }}>{inr(nextFee.remaining)}</b></div> : <Empty title="No pending fees" />}</section>
        </div>
        <section className="panel"><div className="panel-heading"><div><h3>Latest notices</h3></div><Link className="text-link" to="/student/notices">View all →</Link></div>
          {notices.length ? <div style={{ display: "grid", gap: 10 }}>{notices.map((n) => <div key={n._id} className="notice-card"><h4>{n.title}</h4><p>{n.message}</p><small>{formatDate(n.createdAt)}</small></div>)}</div> : <Empty title="No notices" />}</section>
      </div>
    )}</Async>
  );
}
