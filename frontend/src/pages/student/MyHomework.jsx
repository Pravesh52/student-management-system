import { useState } from "react";
import api, { getErrorMessage, assetUrl } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Badge, Empty, Modal } from "../../components/ui";
import { formatDate, isOverdue } from "../../utils/validators";

function SubmitModal({ hw, onClose, onDone }) {
  const sub = hw.submission;
  const [text, setText] = useState(sub?.text || ""); const [file, setFile] = useState(null);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { const fd = new FormData(); fd.append("text", text); if (file) fd.append("file", file);
      await api.post(`/homework/${hw._id}/submit`, fd, { headers: { "Content-Type": "multipart/form-data" } }); onDone(); }
    catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  };
  return (
    <Modal title={sub ? "Update submission" : "Submit homework"} onClose={onClose}>
      <p style={{ fontSize: 13, margin: "0 0 12px" }}><b>{hw.title}</b> — {hw.subject}</p>
      <form className="form-card" onSubmit={submit}>{error && <div className="alert alert-error">{error}</div>}
        <div className="form-grid"><label className="span-2">Your answer<textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} /></label>
          <label className="span-2">Attach file (photo of notebook, PDF...)<input type="file" onChange={(e) => setFile(e.target.files[0] || null)} /></label></div>
        {isOverdue(hw.dueDate) && <div className="warn-box" style={{ marginTop: 12 }}>The due date has passed. This will be marked as late.</div>}
        <div className="form-actions"><button type="button" className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Submitting..." : "Submit"}</button></div>
      </form>
    </Modal>
  );
}

export default function MyHomework() {
  const q = useApi("/homework");
  const [hw, setHw] = useState(null);
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>My homework</h3><p>Submit before the due date.</p></div></div>
      <Async q={q}>{({ items }) => items.length ? <div style={{ display: "grid", gap: 12 }}>{items.map((h) => {
        const s = h.submission;
        return (
          <article key={h._id} className="notice-card">
            <div className="spread"><h4>{h.title}</h4><div className="row"><Badge tone="info">{h.subject}</Badge>
              {s?.gradedAt ? <Badge tone="ok">Graded {s.marks}/{h.maxMarks}</Badge> : s ? <Badge tone="info">Submitted{s.late ? " (late)" : ""}</Badge> : isOverdue(h.dueDate) ? <Badge tone="bad">Overdue</Badge> : <Badge tone="warn">Pending</Badge>}</div></div>
            {h.description && <p>{h.description}</p>}
            {s?.remarks && <p style={{ color: "#2f9a6f" }}>Teacher: {s.remarks}</p>}
            <div className="spread"><div className="row"><small>Due {formatDate(h.dueDate)}</small><small>· By {h.teacher?.name}</small>
              {h.attachmentUrl && <a className="file-link" href={assetUrl(h.attachmentUrl)} target="_blank" rel="noreferrer">Attachment</a>}</div>
              {!s?.gradedAt && <button className="btn btn-primary" onClick={() => setHw(h)}>{s ? "Update submission" : "Submit"}</button>}</div>
          </article>);
      })}</div> : <Empty title="No homework assigned" />}</Async>
      {hw && <SubmitModal hw={hw} onClose={() => setHw(null)} onDone={() => { setHw(null); q.reload(); }} />}
    </section>
  );
}
