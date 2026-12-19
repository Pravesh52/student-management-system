import { useState } from "react";
import { X, Copy, Printer, Check } from "lucide-react";
import Loader from "../common/Loader";
import { assetUrl } from "../../services/api";
import { getInitials } from "../../utils/validators";

export function Avatar({ person, size = 35 }) {
  const style = { width: size, height: size, borderRadius: size * 0.3 };
  if (person?.photoUrl) return <img className="avatar-img" src={assetUrl(person.photoUrl)} alt="" style={style} />;
  return <div className="avatar" style={{ ...style, fontSize: Math.max(10, size * 0.32) }}>{getInitials(person?.name)}</div>;
}

export function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`dialog ${wide ? "dialog-wide" : ""}`} role="dialog" aria-modal="true">
        <div className="dialog-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <div className="dialog-body">{children}</div>
      </div>
    </div>
  );
}

const TONES = { paid: "ok", approved: "ok", present: "ok", active: "ok", pending: "warn", leave: "info", rejected: "bad", absent: "bad", inactive: "bad", late: "bad" };
export const Badge = ({ children, tone }) => <span className={`badge ${tone || TONES[String(children).toLowerCase()] || "info"}`}>{children}</span>;

// useApi ka result le kar loading / error / data handle karta hai
export function Async({ q, children }) {
  if (q.loading && !q.data) return <Loader />;
  if (q.error) return <div className="alert alert-error">{q.error}</div>;
  return q.data ? children(q.data) : null;
}

export const Empty = ({ title = "Nothing here yet", text }) => (
  <div className="empty-state compact-empty"><h3>{title}</h3>{text && <p>{text}</p>}</div>
);

export function Tabs({ tabs, value, onChange }) {
  return <div className="tabs">{tabs.map(([k, label]) => <button key={k} className={`tab ${value === k ? "active" : ""}`} onClick={() => onChange(k)}>{label}</button>)}</div>;
}

export const ProgressBar = ({ percent, tone }) => (
  <div className="progress"><i className={tone || (percent >= 75 ? "ok" : percent >= 50 ? "warn" : "bad")} style={{ width: `${Math.min(100, percent || 0)}%` }} /></div>
);

export const Stat = ({ icon: Icon, label, value, note, tone = "blue" }) => (
  <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={21} /></div>
    <div className="stat-meta"><span>{label}</span><strong>{value}</strong><small>{note}</small></div></article>
);

export const KV = ({ label, children }) => <div className="kv"><small>{label}</small><b>{children || "—"}</b></div>;

// "8-A" jaisi class/section dropdown (rooms = [{classNo, section}])
export function RoomSelect({ rooms, value, onChange, placeholder = "Select class" }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {rooms.map((r) => <option key={r._id || `${r.classNo}-${r.section}`} value={`${r.classNo}-${r.section}`}>Class {r.classNo}-{r.section}</option>)}
    </select>
  );
}
export const parseRoom = (v) => { const [c, s] = (v || "").split("-"); return { classNo: c ? Number(c) : "", section: s || "" }; };

export const CLASS_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);
export const SECTION_OPTIONS = ["A", "B", "C", "D", "E", "F"];

// Register / reset ke baad ID + temp password dikhata hai (sirf ek baar)
export function CredentialsModal({ credentials, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = `CampusFlow Login\nName: ${credentials.name}\nID: ${credentials.userId}\nTemporary password: ${credentials.tempPassword}`;

  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ } };
  const printSlip = () => {
    const w = window.open("", "_blank", "width=480,height=600");
    if (!w) return;
    w.document.write(`<html><head><title>Login slip</title><style>
      body{font-family:Arial,sans-serif;padding:30px}.s{border:2px dashed #4f6bed;border-radius:12px;padding:24px;max-width:360px}
      h2{margin:0 0 4px;color:#2f4bd6}small{color:#666}.r{margin:14px 0}.r span{display:block;font-size:12px;color:#777}
      .r b{font-size:20px;letter-spacing:1px}p{font-size:12px;color:#555;margin-top:18px}</style></head><body><div class="s">
      <h2>CampusFlow</h2><small>Login credentials</small>
      <div class="r"><span>Name</span><b style="font-size:16px;letter-spacing:0">${credentials.name.replace(/</g, "&lt;")}</b></div>
      <div class="r"><span>Login ID</span><b>${credentials.userId}</b></div>
      <div class="r"><span>Temporary password</span><b>${credentials.tempPassword}</b></div>
      <p>Login at the school portal. You must change this password on first login. Keep it private.</p></div>
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  };

  return (
    <Modal title="Account created" onClose={onClose}>
      <p className="muted" style={{ marginBottom: 14 }}>Share these login details with the {credentials.role}. The password is shown only once.</p>
      <div className="cred-box">
        <div><small>Name</small><b>{credentials.name}</b></div>
        <div><small>Login ID</small><b className="mono">{credentials.userId}</b></div>
        <div><small>Temporary password</small><b className="mono">{credentials.tempPassword}</b></div>
      </div>
      <p className="muted" style={{ margin: "12px 0 0" }}>They must change this password on first login.</p>
      {credentials.note && <div className="warn-box" style={{ marginTop: 12, background: "#eef7ff", borderColor: "#cfe5fb", color: "#2f6fa5" }}>{credentials.note}</div>}
      <div className="form-actions">
        <button className="btn btn-light" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy"}</button>
        <button className="btn btn-light" onClick={printSlip}><Printer size={15} /> Print slip</button>
        <button className="btn btn-primary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}
