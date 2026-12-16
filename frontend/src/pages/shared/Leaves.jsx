import { useState } from "react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { Async, Badge, Empty } from "../../components/ui";
import { formatDate, todayISO } from "../../utils/validators";

// Student: leave apply karta hai.  Admin / Class teacher: approve ya reject karte hain.
export default function Leaves() {
  const { user } = useAuth();
  return user.role === "student" ? <StudentLeaves /> : <ReviewLeaves />;
}

function StudentLeaves() {
  const q = useApi("/leaves/my");
  const [f, setF] = useState({ fromDate: todayISO(), toDate: todayISO(), reason: "" });
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const apply = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { await api.post("/leaves", f); setF({ ...f, reason: "" }); q.reload(); } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <section className="panel"><div className="panel-heading"><div><h3>Apply for leave</h3><p>Your class teacher / admin will approve it.</p></div></div>
        <form className="form-card" onSubmit={apply}>{error && <div className="alert alert-error">{error}</div>}
          <div className="form-grid"><label>From *<input type="date" value={f.fromDate} onChange={set("fromDate")} required /></label><label>To *<input type="date" value={f.toDate} min={f.fromDate} onChange={set("toDate")} required /></label>
            <label className="span-2">Reason *<textarea value={f.reason} onChange={set("reason")} required maxLength={500} /></label></div>
          <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? "Sending..." : "Submit application"}</button></div></form></section>
      <section className="panel"><div className="panel-heading"><div><h3>My applications</h3></div></div>
        <Async q={q}>{({ items }) => items.length ? <div style={{ display: "grid", gap: 10 }}>{items.map((l) => (
          <div key={l._id} className="sub-item"><div><b style={{ fontSize: 12 }}>{formatDate(l.fromDate)} → {formatDate(l.toDate)}</b><div className="muted" style={{ margin: "4px 0 0" }}>{l.reason}</div>
            {l.remark && <small className="muted">{l.decidedByName}: {l.remark}</small>}</div><Badge>{l.status}</Badge></div>))}</div> : <Empty title="No leave applications" />}</Async></section>
    </div>
  );
}

function ReviewLeaves() {
  const [status, setStatus] = useState("pending");
  const q = useApi("/leaves", { status });
  const [error, setError] = useState("");
  const decide = async (id, st) => {
    const remark = st === "rejected" ? window.prompt("Reason for rejection (optional):") ?? "" : "";
    try { await api.put(`/leaves/${id}/decision`, { status: st, remark }); q.reload(); } catch (e) { setError(getErrorMessage(e)); }
  };
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Student leave requests</h3><p>Class teachers see their own class; admin sees all.</p></div>
        <select className="ctl" value={status} onChange={(e) => setStatus(e.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="">All</option></select></div>
      {error && <div className="alert alert-error">{error}</div>}
      <Async q={q}>{({ items }) => items.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Class</th><th>Dates</th><th>Reason</th><th>Status</th><th /></tr></thead>
        <tbody>{items.map((l) => (
          <tr key={l._id}><td><b>{l.student?.name}</b><small className="cell-sub">{l.student?.userId}</small></td><td>{l.student ? `${l.student.classNo}-${l.student.section}` : "—"}</td>
            <td>{formatDate(l.fromDate)} → {formatDate(l.toDate)}</td><td style={{ whiteSpace: "normal", minWidth: 180 }}>{l.reason}</td><td><Badge>{l.status}</Badge></td>
            <td>{l.status === "pending" && <div className="row-actions"><button className="btn btn-primary" onClick={() => decide(l._id, "approved")}>Approve</button><button className="btn btn-light" onClick={() => decide(l._id, "rejected")}>Reject</button></div>}</td></tr>))}</tbody></table></div>
        : <Empty title="No leave requests" />}</Async>
    </section>
  );
}
