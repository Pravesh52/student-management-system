import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pencil, KeyRound, Trash2, Power } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Avatar, Badge, KV, Tabs, CredentialsModal, Empty } from "../../components/ui";
import { AttendanceSummary, ResultsView, FeeHistoryModal, FeeStatus } from "../../components/ui/Views";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import IdCardView from "../../components/idcard/IdCard";
import { formatDate, inr } from "../../utils/validators";

function StudentAttendanceTab({ id }) {
  const q = useApi(`/attendance/student/${id}`);
  return <Async q={q}>{(d) => <AttendanceSummary summary={d.summary} days={d.days} />}</Async>;
}
function StudentResultsTab({ id }) {
  const q = useApi(`/marks/student/${id}`);
  return <Async q={q}>{(d) => <ResultsView items={d.items} />}</Async>;
}
function StudentFeesTab({ id }) {
  const q = useApi("/fees", { studentId: id });
  const [history, setHistory] = useState(null);
  return <Async q={q}>{(d) => d.items.length ? <>
    <div className="row" style={{ marginBottom: 14 }}><Badge tone="warn">Pending {inr(d.totals.pending)}</Badge><Badge tone="ok">Paid {inr(d.totals.paid)}</Badge></div>
    <div className="table-scroll"><table><thead><tr><th>Fee</th><th>Target</th><th>Paid</th><th>Pending</th><th>Due</th><th>Status</th><th /></tr></thead>
      <tbody>{d.items.map((f) => <tr key={f._id}><td>{f.title}</td><td>{inr(f.amount)}</td><td>{inr(f.paid)}</td><td>{inr(f.remaining)}</td><td>{formatDate(f.dueDate)}</td><td><FeeStatus fee={f} /></td>
        <td>{f.history.length > 0 && <button className="link-btn" onClick={() => setHistory(f)}>Payments</button>}</td></tr>)}</tbody></table></div>
    <p className="muted" style={{ marginTop: 12 }}>To record a payment, open the Fees page.</p>
    {history && <FeeHistoryModal fee={history} onClose={() => setHistory(null)} />}
  </> : <Empty title="No fee records" />}</Async>;
}

export default function PersonDetail({ type }) {
  const isStudent = type === "student";
  const base = isStudent ? "students" : "teachers";
  const { id } = useParams();
  const navigate = useNavigate();
  const q = useApi(`/${base}/${id}`);
  const [tab, setTab] = useState("overview");
  const [creds, setCreds] = useState(null);
  const [confirm, setConfirm] = useState(null); // reset | status | delete
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true); setError("");
    try {
      const item = q.data.item;
      if (confirm === "reset") { const { data } = await api.post(`/${base}/${id}/reset-password`); setCreds(data.credentials); }
      if (confirm === "status") { await api.patch(`/${base}/${id}/status`, { status: item.status === "active" ? "inactive" : "active" }); q.reload(); }
      if (confirm === "delete") { await api.delete(`/${base}/${id}`); navigate(`/admin/${base}`, { replace: true }); return; }
      setConfirm(null);
    } catch (e) { setError(getErrorMessage(e)); setConfirm(null); } finally { setBusy(false); }
  };

  const texts = {
    reset: ["Reset password?", "A new temporary password will be generated. The old password stops working immediately.", "Reset", "primary"],
    status: [q.data?.item.status === "active" ? "Deactivate account?" : "Activate account?", q.data?.item.status === "active" ? "They will not be able to login until you activate the account again." : "They will be able to login again.", "Confirm", "primary"],
    delete: [`Delete this ${type}?`, "This permanently deletes the account and all related records. This cannot be undone.", "Delete", "danger"],
  };

  return (
    <Async q={q}>{({ item: p, subjects = [], classTeacherOf = [] }) => (
      <div className="stack">
        <div className="back-row"><Link to={`/admin/${base}`}>← Back to {base}</Link></div>
        {error && <div className="alert alert-error">{error}</div>}
        <section className="panel">
          <div className="profile-hero" style={{ borderBottom: 0, paddingBottom: 0 }}>
            <Avatar person={p} size={72} />
            <div className="profile-main"><h2>{p.name}</h2><p className="mono">{p.userId}</p>
              <div className="row"><Badge>{p.status}</Badge>{p.profileComplete ? <Badge tone="ok">Profile complete</Badge> : <Badge tone="warn">Incomplete</Badge>}
                {isStudent && <Badge tone="info">Class {p.classNo}-{p.section}</Badge>}</div></div>
            <div className="row">
              <Link className="btn btn-light" to={`/admin/${base}/${id}/edit`}><Pencil size={15} /> Edit</Link>
              <button className="btn btn-light" onClick={() => setConfirm("reset")}><KeyRound size={15} /> Reset password</button>
              <button className="btn btn-light" onClick={() => setConfirm("status")}><Power size={15} /> {p.status === "active" ? "Deactivate" : "Activate"}</button>
              <button className="btn btn-danger" onClick={() => setConfirm("delete")}><Trash2 size={15} /> Delete</button>
            </div>
          </div>
        </section>
        <section className="panel">
          <Tabs value={tab} onChange={setTab} tabs={[["overview", "Overview"], ...(isStudent ? [["attendance", "Attendance"], ["results", "Results"], ["fees", "Fees"]] : [["teaching", "Teaching"]]), ["idcard", "ID Card"]]} />
          {tab === "overview" && <div className="kv-grid">
            <KV label="Father / Husband">{p.fatherName}</KV>{isStudent && <KV label="Mother">{p.motherName}</KV>}<KV label="Gender">{p.gender}</KV>
            <KV label="Date of birth">{p.dob && formatDate(p.dob)}</KV><KV label="Phone">{p.phone}</KV><KV label={isStudent ? "Admission year" : "Joining year"}>{isStudent ? p.admissionYear : p.joiningYear}</KV>
            {isStudent ? <><KV label="Roll no">{p.rollNo}</KV><KV label="Stream">{p.stream}</KV></> : <><KV label="Designation">{p.designation}</KV><KV label="Qualification">{p.qualification}</KV><KV label="Main subject">{p.mainSubject}</KV></>}
            <div style={{ gridColumn: "1/-1" }}><KV label="Address">{p.address}</KV></div>
            {!p.profileComplete && <div className="warn-box" style={{ gridColumn: "1/-1" }}>Missing for ID card: {p.missingFields.join(", ")}</div>}
          </div>}
          {tab === "attendance" && <StudentAttendanceTab id={id} />}
          {tab === "results" && <StudentResultsTab id={id} />}
          {tab === "fees" && <StudentFeesTab id={id} />}
          {tab === "teaching" && <div className="stack">
            <div><small className="muted">Class teacher of</small><div className="row" style={{ marginTop: 8 }}>{classTeacherOf.length ? classTeacherOf.map((r) => <Badge key={r._id} tone="info">Class {r.classNo}-{r.section}</Badge>) : <span className="muted" style={{ margin: 0 }}>Not a class teacher</span>}</div></div>
            <div><small className="muted">Subjects</small><div className="row" style={{ marginTop: 8 }}>{subjects.length ? subjects.map((s) => <Badge key={s._id} tone="ok">{s.name} · Class {s.classNo}</Badge>) : <span className="muted" style={{ margin: 0 }}>No subjects assigned (Classes & Subjects page)</span>}</div></div></div>}
          {tab === "idcard" && <IdCardView person={p} type={type} />}
        </section>
        {confirm && <ConfirmDialog open title={texts[confirm][0]} message={texts[confirm][1]} confirmText={texts[confirm][2]} tone={texts[confirm][3]} busy={busy} onCancel={() => setConfirm(null)} onConfirm={run} />}
        {creds && <CredentialsModal credentials={creds} onClose={() => setCreds(null)} />}
      </div>
    )}</Async>
  );
}
