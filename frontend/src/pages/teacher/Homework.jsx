import { useState } from "react";
import { Plus, Trash2, Users as UsersIcon } from "lucide-react";
import api, { getErrorMessage, assetUrl } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Badge, Empty, Modal, SECTION_OPTIONS } from "../../components/ui";
import { formatDate, todayISO } from "../../utils/validators";

function NewHomework({ subjects, onClose, onDone }) {
  const [f, setF] = useState({ subjectIdx: "", section: "", title: "", description: "", dueDate: todayISO(), maxMarks: 10 });
  const [file, setFile] = useState(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const s = subjects[f.subjectIdx]; const fd = new FormData();
      fd.append("subject", s.name); fd.append("classNo", s.classNo);
      ["section", "title", "description", "dueDate", "maxMarks"].forEach((k) => fd.append(k, f[k]));
      if (file) fd.append("file", file);
      await api.post("/homework", fd, { headers: { "Content-Type": "multipart/form-data" } }); onDone();
    } catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  };
  return (
    <Modal title="Assign homework" onClose={onClose}>
      <form className="form-card" onSubmit={submit}>{error && <div className="alert alert-error">{error}</div>}
        <div className="form-grid">
          <label className="span-2">Subject & class *<select value={f.subjectIdx} onChange={set("subjectIdx")} required><option value="">Select</option>{subjects.map((s, i) => <option key={s._id} value={i}>{s.name} — Class {s.classNo}</option>)}</select></label>
          <label>Section<select value={f.section} onChange={set("section")}><option value="">All sections</option>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>Max marks<input type="number" min="1" value={f.maxMarks} onChange={set("maxMarks")} /></label>
          <label className="span-2">Title *<input value={f.title} onChange={set("title")} required maxLength={120} /></label>
          <label className="span-2">Instructions<textarea value={f.description} onChange={set("description")} /></label>
          <label>Due date *<input type="date" value={f.dueDate} onChange={set("dueDate")} required /></label>
          <label>Attachment (optional)<input type="file" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
        </div>
        <div className="form-actions"><button type="button" className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Assign"}</button></div>
      </form>
    </Modal>
  );
}

function GradeRow({ item, max, onSaved }) {
  const sub = item.submission;
  const [marks, setMarks] = useState(sub?.marks ?? ""); const [remarks, setRemarks] = useState(sub?.remarks || "");
  const [msg, setMsg] = useState("");
  const save = async () => { try { await api.put(`/homework/submissions/${sub._id}/grade`, { marks, remarks }); setMsg("Saved"); onSaved(); } catch (e) { setMsg(getErrorMessage(e)); } };
  return (
    <div className="sub-item">
      <div style={{ minWidth: 170 }}><b style={{ fontSize: 12 }}>{item.student.name}</b><div className="muted" style={{ margin: "3px 0 0" }}>{item.student.userId} · {item.student.section}</div></div>
      {sub ? <>
        <div style={{ flex: 1, minWidth: 200 }}>{sub.text && <div style={{ fontSize: 12, whiteSpace: "pre-wrap" }}>{sub.text}</div>}
          {sub.fileUrl && <a className="file-link" href={assetUrl(sub.fileUrl)} target="_blank" rel="noreferrer">Open attached file</a>}
          <div className="row" style={{ marginTop: 6 }}><small className="muted">Submitted {formatDate(sub.submittedAt)}</small>{sub.late && <Badge tone="bad">Late</Badge>}</div></div>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <input className="ctl" style={{ width: 70, height: 34, border: "1px solid #e9edf3", borderRadius: 8, padding: "0 8px" }} type="number" min="0" max={max} placeholder={`/${max}`} value={marks} onChange={(e) => setMarks(e.target.value)} />
          <input style={{ width: 150, height: 34, border: "1px solid #e9edf3", borderRadius: 8, padding: "0 8px" }} placeholder="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          <button className="btn btn-primary" onClick={save}>{sub.gradedAt ? "Update" : "Grade"}</button></div>
        {msg && <small className="muted">{msg}</small>}
      </> : <Badge tone="warn">Not submitted</Badge>}
    </div>
  );
}

function Submissions({ hw, onClose, onChanged }) {
  const q = useApi(`/homework/${hw._id}/submissions`);
  return (
    <Modal title={`Submissions — ${hw.title}`} onClose={onClose} wide>
      <Async q={q}>{({ items }) => <div style={{ display: "grid", gap: 10 }}>
        <div className="row"><Badge tone="ok">Submitted {items.filter((i) => i.submission).length}</Badge><Badge tone="warn">Pending {items.filter((i) => !i.submission).length}</Badge></div>
        {items.length ? items.map((it) => <GradeRow key={it.student._id} item={it} max={hw.maxMarks} onSaved={() => { q.reload(); onChanged(); }} />) : <Empty title="No students in this class" />}</div>}</Async>
    </Modal>
  );
}

export default function Homework() {
  const list = useApi("/homework");
  const load = useApi("/academics/my-load");
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const subjects = load.data?.subjects || [];
  const remove = async (id) => { if (!window.confirm("Delete this homework and all submissions?")) return; try { await api.delete(`/homework/${id}`); list.reload(); } catch (e) { setError(getErrorMessage(e)); } };

  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Homework</h3><p>Assign homework and grade submissions.</p></div>
        <button className="btn btn-primary" disabled={!subjects.length} onClick={() => setModal("new")}><Plus size={16} /> Assign homework</button></div>
      {load.data && !subjects.length && <div className="warn-box" style={{ marginBottom: 14 }}>No subjects are assigned to you yet. Ask the admin to assign subjects (Classes & Subjects).</div>}
      {error && <div className="alert alert-error">{error}</div>}
      <Async q={list}>{({ items }) => items.length ? <div style={{ display: "grid", gap: 12 }}>{items.map((h) => (
        <article key={h._id} className="notice-card">
          <div className="spread"><h4>{h.title}</h4><div className="row"><Badge tone="info">{h.subject}</Badge><Badge tone="warn">Class {h.classNo}{h.section ? `-${h.section}` : ""}</Badge></div></div>
          {h.description && <p>{h.description}</p>}
          <div className="spread"><div className="row"><small>Due {formatDate(h.dueDate)}</small><small>· Max {h.maxMarks}</small><Badge tone="ok">{h.stats.submitted} submitted</Badge><Badge tone="info">{h.stats.graded} graded</Badge>
            {h.attachmentUrl && <a className="file-link" href={assetUrl(h.attachmentUrl)} target="_blank" rel="noreferrer">Attachment</a>}</div>
            <div className="row"><button className="btn btn-light" onClick={() => setModal({ hw: h })}><UsersIcon size={14} /> Submissions</button>
              <button className="btn btn-light" onClick={() => remove(h._id)}><Trash2 size={14} /></button></div></div>
        </article>))}</div> : <Empty title="No homework yet" />}</Async>
      {modal === "new" && <NewHomework subjects={subjects} onClose={() => setModal(null)} onDone={() => { setModal(null); list.reload(); }} />}
      {modal?.hw && <Submissions hw={modal.hw} onClose={() => setModal(null)} onChanged={list.reload} />}
    </section>
  );
}
