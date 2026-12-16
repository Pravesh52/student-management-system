import { useState } from "react";
import { Trash2, Plus } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { Async, Badge, Empty, Modal, CLASS_OPTIONS } from "../../components/ui";
import { formatDate } from "../../utils/validators";

export default function Notices() {
  const { user } = useAuth();
  const canPost = user.role !== "student";
  const q = useApi("/notices");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", message: "", audience: "all", classNo: "" });
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const post = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { await api.post("/notices", f); setOpen(false); setF({ title: "", message: "", audience: "all", classNo: "" }); q.reload(); }
    catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const remove = async (id) => { if (window.confirm("Delete this notice?")) { try { await api.delete(`/notices/${id}`); q.reload(); } catch (e) { setError(getErrorMessage(e)); } } };

  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Notices & announcements</h3><p>{canPost ? "Post notices for students and staff." : "Latest updates from your school."}</p></div>
        {canPost && <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> New notice</button>}</div>
      {error && !open && <div className="alert alert-error">{error}</div>}
      <Async q={q}>{({ items }) => items.length ? <div style={{ display: "grid", gap: 12 }}>{items.map((n) => (
        <article key={n._id} className="notice-card">
          <div className="spread"><h4>{n.title}</h4>
            <div className="row"><Badge tone="info">{n.audience === "all" ? "Everyone" : n.audience === "student" ? "Students" : "Teachers"}</Badge>{n.classNo && <Badge tone="warn">Class {n.classNo}</Badge>}
              {(user.role === "admin" || n.createdBy === user.id) && <button className="icon-btn" onClick={() => remove(n._id)} title="Delete"><Trash2 size={15} /></button>}</div></div>
          <p>{n.message}</p><small>{n.createdByName} ({n.createdByRole}) · {formatDate(n.createdAt)}</small>
        </article>))}</div> : <Empty title="No notices yet" />}</Async>
      {open && <Modal title="New notice" onClose={() => setOpen(false)}>
        <form className="form-card" onSubmit={post}>{error && <div className="alert alert-error">{error}</div>}
          <div className="form-grid">
            <label className="span-2">Title *<input value={f.title} onChange={set("title")} required maxLength={120} /></label>
            <label className="span-2">Message *<textarea value={f.message} onChange={set("message")} required rows={5} /></label>
            {user.role === "admin" && <label>Audience<select value={f.audience} onChange={set("audience")}><option value="all">Everyone</option><option value="student">Students</option><option value="teacher">Teachers</option></select></label>}
            <label>Class (optional)<select value={f.classNo} onChange={set("classNo")}><option value="">All classes</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></label>
          </div>
          <div className="form-actions"><button type="button" className="btn btn-light" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Posting..." : "Post notice"}</button></div>
        </form></Modal>}
    </section>
  );
}
