import { useState } from "react";
import { Plus, Trash2, FileText, Video, Link as LinkIcon } from "lucide-react";
import api, { getErrorMessage, assetUrl } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Badge, Empty, Modal } from "../../components/ui";
import { formatDate } from "../../utils/validators";

export const noteIcon = { file: FileText, video: Video, link: LinkIcon };

function NewNote({ subjects, onClose, onDone }) {
  const [f, setF] = useState({ subjectIdx: "", title: "", description: "", kind: "file", url: "" });
  const [file, setFile] = useState(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const s = subjects[f.subjectIdx]; const fd = new FormData();
      fd.append("subject", s.name); fd.append("classNo", s.classNo);
      ["title", "description", "kind", "url"].forEach((k) => fd.append(k, f[k]));
      if (file) fd.append("file", file);
      await api.post("/notes", fd, { headers: { "Content-Type": "multipart/form-data" } }); onDone();
    } catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  };
  return (
    <Modal title="Add study material" onClose={onClose}>
      <form className="form-card" onSubmit={submit}>{error && <div className="alert alert-error">{error}</div>}
        <div className="form-grid">
          <label className="span-2">Subject & class *<select value={f.subjectIdx} onChange={set("subjectIdx")} required><option value="">Select</option>{subjects.map((s, i) => <option key={s._id} value={i}>{s.name} — Class {s.classNo}</option>)}</select></label>
          <label className="span-2">Title *<input value={f.title} onChange={set("title")} required placeholder="e.g. Chapter 4 — Notes" /></label>
          <label className="span-2">Description<textarea value={f.description} onChange={set("description")} /></label>
          <label>Type<select value={f.kind} onChange={set("kind")}><option value="file">File (PDF / notes)</option><option value="video">Video link</option><option value="link">Other link</option></select></label>
          {f.kind === "file" ? <label key="file">File *<input type="file" onChange={(e) => setFile(e.target.files[0] || null)} required /></label>
            : <label key="link">Link *<input type="url" value={f.url} onChange={set("url")} placeholder="https://..." required /></label>}
        </div>
        <div className="form-actions"><button type="button" className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Uploading..." : "Add"}</button></div>
      </form>
    </Modal>
  );
}

export function NoteCard({ n, onDelete }) {
  const Icon = noteIcon[n.kind];
  const href = n.kind === "file" ? assetUrl(n.fileUrl) : n.url;
  return (
    <article className="notice-card">
      <div className="spread"><div className="row"><Icon size={18} color="#4f6bed" /><h4 style={{ margin: 0 }}>{n.title}</h4></div><div className="row"><Badge tone="info">{n.subject}</Badge><Badge tone="warn">Class {n.classNo}</Badge></div></div>
      {n.description && <p style={{ marginTop: 8 }}>{n.description}</p>}
      <div className="spread"><div className="row"><a className="btn btn-light" href={href} target="_blank" rel="noreferrer">{n.kind === "file" ? "Open file" : "Open link"}</a><small>{n.teacher?.name} · {formatDate(n.createdAt)}</small></div>
        {onDelete && <button className="btn btn-light" onClick={() => onDelete(n._id)}><Trash2 size={14} /></button>}</div>
    </article>
  );
}

export default function Notes() {
  const list = useApi("/notes"); const load = useApi("/academics/my-load");
  const [open, setOpen] = useState(false); const [error, setError] = useState("");
  const subjects = load.data?.subjects || [];
  const remove = async (id) => { if (!window.confirm("Delete this material?")) return; try { await api.delete(`/notes/${id}`); list.reload(); } catch (e) { setError(getErrorMessage(e)); } };
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Notes & videos</h3><p>Share study material with your classes.</p></div>
        <button className="btn btn-primary" disabled={!subjects.length} onClick={() => setOpen(true)}><Plus size={16} /> Add material</button></div>
      {load.data && !subjects.length && <div className="warn-box" style={{ marginBottom: 14 }}>No subjects are assigned to you yet.</div>}
      {error && <div className="alert alert-error">{error}</div>}
      <Async q={list}>{({ items }) => items.length ? <div style={{ display: "grid", gap: 12 }}>{items.map((n) => <NoteCard key={n._id} n={n} onDelete={remove} />)}</div> : <Empty title="No material uploaded yet" />}</Async>
      {open && <NewNote subjects={subjects} onClose={() => setOpen(false)} onDone={() => { setOpen(false); list.reload(); }} />}
    </section>
  );
}
