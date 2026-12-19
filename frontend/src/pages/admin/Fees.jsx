import { useEffect, useState } from "react";
import { Plus, Trash2, History } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Badge, Empty, Modal, CLASS_OPTIONS, SECTION_OPTIONS } from "../../components/ui";
import { FeeHistoryModal, FeeStatus } from "../../components/ui/Views";
import { formatDate, inr, todayISO } from "../../utils/validators";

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
      const { data } = await api.post("/fees", body); onDone(data.message);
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
          <label>Target fee per student (₹) *<input type="number" min="1" value={f.amount} onChange={set("amount")} required /></label>
          <label>Due date *<input type="date" value={f.dueDate} onChange={set("dueDate")} required /></label>
        </div>
        <p className="muted" style={{ margin: "12px 0 0" }}>This is the target amount. If a student pays less, record the received amount later — the rest stays pending.</p>
        <div className="form-actions"><button type="button" className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Assign fee"}</button></div>
      </form>
    </Modal>
  );
}

// Jitna paisa mila utna daalo, baaki khud pending me chala jayega
function PayModal({ fee, onClose, onDone }) {
  const [amount, setAmount] = useState(String(fee.remaining));
  const [mode, setMode] = useState("Cash");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const num = Number(amount);
  const valid = num > 0 && num <= fee.remaining;
  const left = fee.remaining - (num || 0);

  const pay = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { const { data } = await api.put(`/fees/${fee._id}/pay`, { amount: num, mode }); onDone(data.message); }
    catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  };
  return (
    <Modal title="Record payment" onClose={onClose}>
      <form onSubmit={pay}>
        {error && <div className="alert alert-error">{error}</div>}
        <p style={{ fontSize: 13, margin: "0 0 12px" }}><b>{fee.student?.name}</b> — {fee.title}</p>
        <div className="row" style={{ marginBottom: 14 }}><Badge tone="info">Target {inr(fee.amount)}</Badge><Badge tone="ok">Paid {inr(fee.paid)}</Badge><Badge tone="warn">Remaining {inr(fee.remaining)}</Badge></div>
        <div className="form-grid">
          <label className="span-2">Amount received now (₹)
            <input type="number" min="1" max={fee.remaining} value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
          </label>
          <label className="span-2">Payment mode<select value={mode} onChange={(e) => setMode(e.target.value)}>{["Cash", "UPI", "Card", "Bank Transfer", "Cheque"].map((m) => <option key={m}>{m}</option>)}</select></label>
        </div>
        <div className="warn-box" style={{ marginTop: 14, ...(valid && left === 0 ? { background: "#eaf8f1", borderColor: "#cfeedd", color: "#2f9a6f" } : {}) }}>
          {!valid ? `Enter an amount between ₹1 and ${inr(fee.remaining)}.` : left > 0 ? <>After this payment <b>{inr(left)}</b> will stay in pending.</> : "This will complete the fee. Nothing remains pending."}
        </div>
        <div className="form-actions"><button type="button" className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy || !valid}>{busy ? "Saving..." : "Save payment & generate receipt"}</button></div>
      </form>
    </Modal>
  );
}

export default function Fees() {
  const [f, setF] = useState({ status: "", classNo: "", section: "" });
  const q = useApi("/fees", f);
  const [modal, setModal] = useState(null); // "assign" | {pay: fee} | {history: fee}
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const done = (message) => { setModal(null); setNotice(message || ""); q.reload(); };
  const remove = async (fee) => { if (!window.confirm("Delete this fee record?")) return; try { await api.delete(`/fees/${fee._id}`); q.reload(); } catch (e) { setError(getErrorMessage(e)); } };

  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Fee records</h3><p>Assign a target fee, then record what each student actually pays. The balance stays pending.</p></div>
        <button className="btn btn-primary" onClick={() => setModal("assign")}><Plus size={16} /> Assign fee</button></div>
      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert" style={{ background: "#eaf8f1", color: "#2f9a6f", border: "1px solid #cfeedd" }}>{notice}</div>}
      <div className="inline-controls">
        <select value={f.status} onChange={set("status")}><option value="">All status</option><option value="pending">Pending (incl. partial)</option><option value="partial">Partially paid</option><option value="paid">Fully paid</option></select>
        <select value={f.classNo} onChange={set("classNo")}><option value="">All classes</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
        <select value={f.section} onChange={set("section")} disabled={!f.classNo}><option value="">All sections</option>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <Async q={q}>{({ items, totals }) => <>
        <div className="row" style={{ marginBottom: 14 }}><Badge tone="warn">Pending {inr(totals.pending)}</Badge><Badge tone="ok">Collected {inr(totals.paid)}</Badge></div>
        {items.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Class</th><th>Fee</th><th>Target</th><th>Paid</th><th>Pending</th><th>Due</th><th>Status</th><th /></tr></thead>
          <tbody>{items.map((x) => (
            <tr key={x._id}><td><b>{x.student?.name}</b><small className="cell-sub">{x.student?.userId}</small></td><td>{x.student ? `${x.student.classNo}-${x.student.section}` : "—"}</td>
              <td>{x.title}</td><td>{inr(x.amount)}</td><td style={{ color: "#2f9a6f", fontWeight: 700 }}>{inr(x.paid)}</td><td style={{ color: x.remaining ? "#c98219" : "#9ba5b4", fontWeight: 700 }}>{inr(x.remaining)}</td>
              <td>{formatDate(x.dueDate)}</td><td><FeeStatus fee={x} /></td>
              <td><div className="row-actions">
                {x.remaining > 0 && <button className="btn btn-primary" onClick={() => setModal({ pay: x })}>{x.paid > 0 ? "Add payment" : "Record payment"}</button>}
                {x.history.length > 0 && <button title="Payments & receipts" onClick={() => setModal({ history: x })}><History size={15} /></button>}
                <button title="Delete" onClick={() => remove(x)}><Trash2 size={15} /></button></div></td></tr>))}</tbody></table></div>
          : <Empty title="No fee records" text="Use “Assign fee” to create fees." />}
      </>}</Async>
      {modal === "assign" && <AssignFee onClose={() => setModal(null)} onDone={done} />}
      {modal?.pay && <PayModal fee={modal.pay} onClose={() => setModal(null)} onDone={done} />}
      {modal?.history && <FeeHistoryModal fee={modal.history} onClose={() => setModal(null)} />}
    </section>
  );
}
