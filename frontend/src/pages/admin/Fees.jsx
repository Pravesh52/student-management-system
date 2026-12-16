import { useEffect, useState } from "react";
import { Plus, Trash2, Receipt } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Badge, Empty, Modal, CLASS_OPTIONS, SECTION_OPTIONS } from "../../components/ui";
import { ReceiptView } from "../../components/ui/Views";
import { formatDate, inr, isOverdue, todayISO } from "../../utils/validators";

function AssignFee({ onClose, onDone }) {
  const [f, setF] = useState({ target: "class", classNo: "", section: "", studentId: "", title: "", amount: "", dueDate: todayISO() });
  const [students, setStudents] = useState([]);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (f.target === "student" && f.classNo && f.section) {
      api.get(`/academics/classrooms/${f.classNo}/${f.section}/students`).then((r) => setStudents(r.data.items)).catch(() => setStudents([]));
    }
  }, [f.target, f.classNo, f.section]);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const body = { title: f.title, amount: f.amount, dueDate: f.dueDate };
      if (f.target === "student") body.studentId = f.studentId; else { body.classNo = f.classNo; body.section = f.section; }
      await api.post("/fees", body); onDone();
    } catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  };
  return (
    <Modal title="Assign fee" onClose={onClose}>
      <form className="form-card" onSubmit={submit}>{error && <div className="alert alert-error">{error}</div>}
        <div className="form-grid">
          <label className="span-2">Assign to<select value={f.target} onChange={set("target")}><option value="class">Entire class</option><option value="student">One student</option></select></label>
          <label>Class *<select value={f.classNo} onChange={set("classNo")} required><option value="">Select</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></label>
          <label>Section {f.target === "student" ? "*" : "(optional)"}<select value={f.section} onChange={set("section")} required={f.target === "student"}><option value="">{f.target === "class" ? "All sections" : "Select"}</option>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select></label>
          {f.target === "student" && <label className="span-2">Student *<select value={f.studentId} onChange={set("studentId")} required><option value="">Select student</option>{students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.userId})</option>)}</select></label>}
          <label className="span-2">Fee title *<input value={f.title} onChange={set("title")} placeholder="e.g. Tuition fee - Quarter 3" required /></label>
          <label>Amount (₹) *<input type="number" min="1" value={f.amount} onChange={set("amount")} required /></label>
          <label>Due date *<input type="date" value={f.dueDate} onChange={set("dueDate")} required /></label>
        </div>
        <div className="form-actions"><button type="button" className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Assign fee"}</button></div>
      </form>
    </Modal>
  );
}

function PayModal({ fee, onClose, onDone }) {
  const [mode, setMode] = useState("Cash"); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const pay = async () => { setBusy(true); try { await api.put(`/fees/${fee._id}/pay`, { mode }); onDone(); } catch (e) { setError(getErrorMessage(e)); setBusy(false); } };
  return (
    <Modal title="Record payment" onClose={onClose}>
      {error && <div className="alert alert-error">{error}</div>}
      <p style={{ fontSize: 13 }}><b>{fee.student?.name}</b> — {fee.title}<br />Amount: <b>{inr(fee.amount)}</b></p>
      <div className="form-grid"><label className="span-2">Payment mode<select value={mode} onChange={(e) => setMode(e.target.value)}>{["Cash", "UPI", "Card", "Bank Transfer", "Cheque"].map((m) => <option key={m}>{m}</option>)}</select></label></div>
      <div className="form-actions"><button className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={pay}>{busy ? "Saving..." : "Mark as paid & generate receipt"}</button></div>
    </Modal>
  );
}

export default function Fees() {
  const [f, setF] = useState({ status: "", classNo: "", section: "" });
  const q = useApi("/fees", f);
  const [modal, setModal] = useState(null); // assign | {pay: fee} | {receipt: fee}
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const done = () => { setModal(null); q.reload(); };
  const remove = async (fee) => { if (!window.confirm("Delete this fee record?")) return; try { await api.delete(`/fees/${fee._id}`); q.reload(); } catch (e) { setError(getErrorMessage(e)); } };

  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Fee records</h3><p>Assign fees to a class or student and record payments.</p></div>
        <button className="btn btn-primary" onClick={() => setModal("assign")}><Plus size={16} /> Assign fee</button></div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="inline-controls">
        <select value={f.status} onChange={set("status")}><option value="">All status</option><option value="pending">Pending</option><option value="paid">Paid</option></select>
        <select value={f.classNo} onChange={set("classNo")}><option value="">All classes</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
        <select value={f.section} onChange={set("section")} disabled={!f.classNo}><option value="">All sections</option>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <Async q={q}>{({ items, totals }) => <>
        <div className="row" style={{ marginBottom: 14 }}><Badge tone="warn">Pending {inr(totals.pending)}</Badge><Badge tone="ok">Collected {inr(totals.paid)}</Badge></div>
        {items.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Class</th><th>Fee</th><th>Amount</th><th>Due</th><th>Status</th><th /></tr></thead>
          <tbody>{items.map((x) => (
            <tr key={x._id}><td><b>{x.student?.name}</b><small className="cell-sub">{x.student?.userId}</small></td><td>{x.student ? `${x.student.classNo}-${x.student.section}` : "—"}</td>
              <td>{x.title}</td><td>{inr(x.amount)}</td><td>{formatDate(x.dueDate)}</td>
              <td>{x.status === "paid" ? <Badge tone="ok">Paid</Badge> : isOverdue(x.dueDate) ? <Badge tone="bad">Overdue</Badge> : <Badge tone="warn">Pending</Badge>}</td>
              <td><div className="row-actions">
                {x.status === "pending" ? <button className="btn btn-primary" onClick={() => setModal({ pay: x })}>Mark paid</button> : <button title="Receipt" onClick={() => setModal({ receipt: x })}><Receipt size={15} /></button>}
                <button title="Delete" onClick={() => remove(x)}><Trash2 size={15} /></button></div></td></tr>))}</tbody></table></div>
          : <Empty title="No fee records" text="Use “Assign fee” to create fees." />}
      </>}</Async>
      {modal === "assign" && <AssignFee onClose={() => setModal(null)} onDone={done} />}
      {modal?.pay && <PayModal fee={modal.pay} onClose={() => setModal(null)} onDone={done} />}
      {modal?.receipt && <Modal title="Fee receipt" onClose={() => setModal(null)}><ReceiptView fee={modal.receipt} /></Modal>}
    </section>
  );
}
