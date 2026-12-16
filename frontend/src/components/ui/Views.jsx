import { Printer } from "lucide-react";
import { ProgressBar, Empty, Badge, KV } from "./index";
import Logo from "../common/Logo";
import { formatDate, inr } from "../../utils/validators";

export function AttendanceSummary({ summary, days = [] }) {
  if (!summary.total) return <Empty title="No attendance recorded yet" />;
  return (
    <div className="stack">
      <div className="row" style={{ gap: 30 }}>
        <div><div className="big-percent">{summary.percent}%</div><small className="muted">Overall attendance</small></div>
        <div style={{ flex: 1, minWidth: 180 }}><ProgressBar percent={summary.percent} />
          <div className="row" style={{ marginTop: 10 }}>
            <Badge tone="ok">Present {summary.present}</Badge><Badge tone="bad">Absent {summary.absent}</Badge><Badge tone="warn">Leave {summary.leave}</Badge>
          </div></div>
      </div>
      {summary.percent < 75 && <div className="warn-box">Attendance is below 75%. Regular attendance is important.</div>}
      {days.length > 0 && <div><small className="muted">Recent days</small>
        <div className="day-chips" style={{ marginTop: 8 }}>{days.map((d) => <span key={d.date} className={`day-chip ${d.status}`} title={d.status}>{formatDate(d.date)} · {d.status[0].toUpperCase()}</span>)}</div></div>}
    </div>
  );
}

export function ResultsView({ items, student, printable = false }) {
  if (!items.length) return <Empty title="No results published yet" text="Marks will appear here once teachers enter them." />;
  return (
    <div className="stack">
      {printable && <div className="no-print"><button className="btn btn-light" onClick={() => window.print()}><Printer size={15} /> Print report card</button></div>}
      <div className="print-area stack">
        {printable && student && (
          <div className="row" style={{ gap: 14 }}><Logo size={42} /><div><b style={{ fontSize: 16 }}>CampusFlow — Report Card</b>
            <div className="muted" style={{ margin: 0 }}>{student.name} · {student.userId} · Class {student.classNo}-{student.section}</div></div></div>
        )}
        {items.map((g) => (
          <div key={`${g.academicYear}-${g.exam}`} className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-heading"><div><h3>{g.exam}</h3><p>Academic year {g.academicYear}</p></div>
              <div className="row"><Badge tone="info">{g.total}/{g.max}</Badge><Badge tone={g.percent >= 40 ? "ok" : "bad"}>{g.percent}% · Grade {g.grade}</Badge></div></div>
            <div className="table-scroll"><table><thead><tr><th>Subject</th><th>Marks</th><th>Out of</th><th>%</th></tr></thead>
              <tbody>{g.subjects.map((s) => <tr key={s.subject}><td>{s.subject}</td><td>{s.marks}</td><td>{s.maxMarks}</td><td>{Math.round((s.marks / s.maxMarks) * 100)}%</td></tr>)}</tbody></table></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReceiptView({ fee }) {
  return (
    <div className="stack">
      <div className="print-area">
        <div className="panel" style={{ boxShadow: "none" }}>
          <div className="spread" style={{ marginBottom: 14 }}>
            <div className="row" style={{ gap: 12 }}><Logo size={44} /><div><b style={{ fontSize: 17 }}>CampusFlow</b><div className="muted" style={{ margin: 0 }}>Fee Receipt</div></div></div>
            <div style={{ textAlign: "right" }}><b className="mono">{fee.receiptNo}</b><div className="muted" style={{ margin: 0 }}>{formatDate(fee.paidOn)}</div></div>
          </div>
          <div className="kv-grid">
            <KV label="Student">{fee.student?.name}</KV><KV label="ID">{fee.student?.userId}</KV>
            <KV label="Class">{fee.student ? `${fee.student.classNo}-${fee.student.section}` : ""}</KV>
            <KV label="Father">{fee.student?.fatherName}</KV><KV label="Fee for">{fee.title}</KV><KV label="Payment mode">{fee.mode}</KV>
          </div>
          <div className="spread" style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #eef1f7" }}>
            <b>Amount paid</b><b style={{ fontSize: 20 }}>{inr(fee.amount)}</b>
          </div>
        </div>
      </div>
      <div className="no-print"><button className="btn btn-primary" onClick={() => window.print()}><Printer size={15} /> Print receipt</button></div>
    </div>
  );
}
