import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { Async, Avatar, Badge, KV, ProgressBar, Tabs } from "../../components/ui";
import IdCardView from "../../components/idcard/IdCard";
import { formatDate, toInputDate } from "../../utils/validators";

function EditForm({ profile, role, onSaved }) {
  const isStudent = role === "student";
  const [form, setForm] = useState({});
  const [photo, setPhoto] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" }); const [busy, setBusy] = useState(false);
  useEffect(() => { setForm({ ...profile, dob: toInputDate(profile.dob) }); }, [profile]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const fields = isStudent ? ["fatherName", "motherName", "gender", "dob", "address", "phone"] : ["fatherName", "gender", "dob", "address", "phone", "qualification"];

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg({ type: "", text: "" });
    try {
      const fd = new FormData(); fields.forEach((k) => fd.append(k, form[k] ?? "")); if (photo) fd.append("photo", photo);
      await api.put("/profile", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setPhoto(null); setMsg({ type: "ok", text: "Profile updated." }); onSaved();
    } catch (err) { setMsg({ type: "error", text: getErrorMessage(err) }); } finally { setBusy(false); }
  };

  return (
    <form className="form-card" onSubmit={save}>
      {msg.text && <div className="alert" style={msg.type === "ok" ? { background: "#eaf8f1", color: "#2f9a6f", border: "1px solid #cfeedd" } : { background: "#fff1f1", color: "#c64e57" }}>{msg.text}</div>}
      <div className="form-grid">
        <label className="span-2">Photo (JPG/PNG, max 2 MB)<div className="photo-input">
          {photo ? <img className="avatar-img" src={URL.createObjectURL(photo)} alt="" style={{ width: 64, height: 64, borderRadius: 16 }} /> : <Avatar person={profile} size={64} />}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setPhoto(e.target.files[0] || null)} /></div></label>
        <label>{isStudent ? "Father's name" : "Father's / Husband's name"}<input value={form.fatherName || ""} onChange={set("fatherName")} /></label>
        {isStudent && <label>Mother's name<input value={form.motherName || ""} onChange={set("motherName")} /></label>}
        <label>Gender<select value={form.gender || ""} onChange={set("gender")}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></label>
        <label>Date of birth<input type="date" value={form.dob || ""} onChange={set("dob")} /></label>
        <label>Phone (10 digits)<input value={form.phone || ""} onChange={set("phone")} maxLength={10} inputMode="numeric" /></label>
        {!isStudent && <label>Qualification<input value={form.qualification || ""} onChange={set("qualification")} /></label>}
        <label className="span-2">Address<textarea value={form.address || ""} onChange={set("address")} /></label>
      </div>
      <p className="muted" style={{ margin: "12px 0 0" }}>Name, class and ID can only be changed by the school office.</p>
      <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Save profile"}</button></div>
    </form>
  );
}

export default function MyProfile() {
  const { user } = useAuth();
  const q = useApi("/profile");
  const [tab, setTab] = useState("view");
  return (
    <Async q={q}>{({ profile: p, subjects = [], classTeacherOf = [] }) => {
      const isStudent = user.role === "student";
      const total = isStudent ? 9 : 8;
      const percent = Math.round(((total - p.missingFields.length) / total) * 100);
      return (
        <div className="stack">
          <section className="panel">
            <div className="profile-hero" style={{ borderBottom: 0, paddingBottom: 0 }}>
              <Avatar person={p} size={72} />
              <div className="profile-main"><h2>{p.name}</h2><p className="mono">{p.userId}</p>
                <div className="row">{isStudent ? <Badge tone="info">Class {p.classNo}-{p.section}</Badge> : <Badge tone="info">{p.designation || "Teacher"}</Badge>}
                  {p.profileComplete ? <Badge tone="ok">Profile complete</Badge> : <Badge tone="warn">Profile {percent}% complete</Badge>}</div></div>
            </div>
            {!p.profileComplete && <div style={{ marginTop: 16 }}><ProgressBar percent={percent} />
              <div className="warn-box" style={{ marginTop: 10 }}>Complete your profile to get your ID card. Missing: <b>{p.missingFields.join(", ")}</b>
                {p.missingFields.some((m) => ["Designation", "Joining year", "Class", "Section", "Admission year"].includes(m)) && " (some fields are filled by the school office)"}</div></div>}
          </section>
          <section className="panel">
            <Tabs value={tab} onChange={setTab} tabs={[["view", "My details"], ["edit", "Edit profile"], ["idcard", "ID Card"]]} />
            {tab === "view" && <div className="kv-grid">
              <KV label="Father / Husband">{p.fatherName}</KV>{isStudent && <KV label="Mother">{p.motherName}</KV>}<KV label="Gender">{p.gender}</KV>
              <KV label="Date of birth">{p.dob && formatDate(p.dob)}</KV><KV label="Phone">{p.phone}</KV><KV label={isStudent ? "Admission year" : "Joining year"}>{isStudent ? p.admissionYear : p.joiningYear}</KV>
              {isStudent ? <><KV label="Roll no">{p.rollNo}</KV><KV label="Stream">{p.stream}</KV></> : <><KV label="Designation">{p.designation}</KV><KV label="Qualification">{p.qualification}</KV></>}
              <div style={{ gridColumn: "1/-1" }}><KV label="Address">{p.address}</KV></div>
              {!isStudent && <div style={{ gridColumn: "1/-1" }}><small className="muted">My classes & subjects</small>
                <div className="row" style={{ marginTop: 8 }}>{classTeacherOf.map((r) => <Badge key={r._id} tone="info">Class teacher {r.classNo}-{r.section}</Badge>)}{subjects.map((s) => <Badge key={s._id} tone="ok">{s.name} · Class {s.classNo}</Badge>)}
                  {!classTeacherOf.length && !subjects.length && <span className="muted" style={{ margin: 0 }}>Nothing assigned yet.</span>}</div></div>}
            </div>}
            {tab === "edit" && <EditForm profile={p} role={user.role} onSaved={q.reload} />}
            {tab === "idcard" && <IdCardView person={p} type={user.role} />}
          </section>
        </div>
      );
    }}</Async>
  );
}
