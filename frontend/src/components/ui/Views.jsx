import { useState } from "react";
import { Printer, ArrowLeft } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { ProgressBar, Empty, Badge, KV, Modal } from "./index";
import Logo from "../common/Logo";
import { formatDate, inr, isOverdue } from "../../utils/validators";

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

// Fee ka status: Paid / Partial (baaki pending) / Overdue / Pending
export function FeeStatus({ fee }) {
  if (fee.remaining <= 0) return <Badge tone="ok">Paid</Badge>;
  if (fee.status === "partial") return <Badge tone={isOverdue(fee.dueDate) ? "bad" : "warn"}>Partial · {inr(fee.remaining)} left</Badge>;
  return isOverdue(fee.dueDate) ? <Badge tone="bad">Overdue</Badge> : <Badge tone="warn">Pending</Badge>;
}

// Ek payment ki receipt (partial payment me balance bhi dikhta hai)
export function ReceiptView({ fee, payment }) {
  return (
    <div className="stack">
      <div className="print-area">
        <div className="panel" style={{ boxShadow: "none" }}>
          <div className="spread" style={{ marginBottom: 14 }}>
            <div className="row" style={{ gap: 12 }}><Logo size={44} /><div><b style={{ fontSize: 17 }}>CampusFlow</b><div className="muted" style={{ margin: 0 }}>Fee Receipt</div></div></div>
            <div style={{ textAlign: "right" }}><b className="mono">{payment.receiptNo}</b><div className="muted" style={{ margin: 0 }}>{formatDate(payment.paidOn)}</div></div>
          </div>
          <div className="kv-grid">
            <KV label="Student">{fee.student?.name}</KV><KV label="ID">{fee.student?.userId}</KV>
            <KV label="Class">{fee.student ? `${fee.student.classNo}-${fee.student.section}` : ""}</KV>
            <KV label="Father">{fee.student?.fatherName}</KV><KV label="Fee for">{fee.title}</KV><KV label="Payment mode">{payment.mode}</KV>
          </div>
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #eef1f7", display: "grid", gap: 8 }}>
            <div className="spread"><span>Total fee</span><b>{inr(fee.amount)}</b></div>
            <div className="spread"><span>Paid earlier</span><b>{inr(payment.paidSoFar - payment.amount)}</b></div>
            <div className="spread"><b>Amount paid now</b><b style={{ fontSize: 20 }}>{inr(payment.amount)}</b></div>
            <div className="spread"><span>Balance pending</span><b style={{ color: payment.balanceAfter > 0 ? "#c98219" : "#2f9a6f" }}>{payment.balanceAfter > 0 ? inr(payment.balanceAfter) : "Nil (fully paid)"}</b></div>
          </div>
        </div>
      </div>
      <div className="no-print"><button className="btn btn-primary" onClick={() => window.print()}><Printer size={15} /> Print receipt</button></div>
    </div>
  );
}

// Fee ki saari payments + har payment ki receipt
export function FeeHistoryModal({ fee, onClose }) {
  const [rc, setRc] = useState(null);
  const [error, setError] = useState("");
  const open = async (p) => {
    setError("");
    try { const { data } = await api.get(`/fees/receipt/${fee._id}`, { params: { payment: p._id } }); setRc(data); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  return (
    <Modal title={rc ? "Fee receipt" : `Payments — ${fee.title}`} onClose={onClose}>
      {error && <div className="alert alert-error">{error}</div>}
      {rc ? <>
        <button className="link-btn" style={{ marginBottom: 12 }} onClick={() => setRc(null)}><ArrowLeft size={12} style={{ verticalAlign: -2 }} /> All payments</button>
        <ReceiptView fee={rc.item} payment={rc.payment} />
      </> : <div className="stack">
        <div className="row"><Badge tone="info">Target {inr(fee.amount)}</Badge><Badge tone="ok">Paid {inr(fee.paid)}</Badge><Badge tone={fee.remaining > 0 ? "warn" : "ok"}>Remaining {inr(fee.remaining)}</Badge></div>
        {fee.history.length ? <div className="table-scroll"><table><thead><tr><th>Date</th><th>Amount</th><th>Mode</th><th>Receipt</th><th /></tr></thead>
          <tbody>{fee.history.map((p) => <tr key={p._id}><td>{formatDate(p.paidOn)}</td><td><b>{inr(p.amount)}</b></td><td>{p.mode || "—"}</td><td className="mono">{p.receiptNo}</td>
            <td><button className="link-btn" onClick={() => open(p)}>Receipt</button></td></tr>)}</tbody></table></div> : <Empty title="No payment received yet" />}
      </div>}
    </Modal>
  );
}
