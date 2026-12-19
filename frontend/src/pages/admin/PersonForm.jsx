import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../../services/api";
import { CredentialsModal, Avatar, CLASS_OPTIONS, SECTION_OPTIONS } from "../../components/ui";
import Loader from "../../components/common/Loader";
import { inr, toInputDate } from "../../utils/validators";

const BLANK = { name: "", fatherName: "", motherName: "", gender: "", dob: "", phone: "", address: "", classNo: "", section: "A", stream: "", admissionYear: new Date().getFullYear(), rollNo: "", admissionFee: "", totalFee: "", feeDueDate: "", designation: "", qualification: "", mainSubject: "", joiningYear: new Date().getFullYear() };
const FIELDS = {
  student: ["name", "fatherName", "motherName", "gender", "dob", "phone", "address", "classNo", "section", "stream", "admissionYear", "rollNo"],
  teacher: ["name", "fatherName", "gender", "dob", "phone", "address", "designation", "qualification", "mainSubject", "joiningYear"],
};

export default function PersonForm({ type }) {
  const isStudent = type === "student";
  const base = isStudent ? "students" : "teachers";
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(BLANK);
  const [photo, setPhoto] = useState(null);
  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [creds, setCreds] = useState(null);

  useEffect(() => {
    if (!editing) return;
    api.get(`/${base}/${id}`).then(({ data }) => {
      setExisting(data.item);
      setForm({ ...BLANK, ...data.item, dob: toInputDate(data.item.dob) });
    }).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [id, base, editing]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError(""); setSaving(true);
    try {
      const fd = new FormData();
      FIELDS[type].forEach((k) => fd.append(k, form[k] ?? ""));
      if (photo) fd.append("photo", photo);
      if (!editing && isStudent) ["admissionFee", "totalFee", "feeDueDate"].forEach((k) => fd.append(k, form[k] ?? ""));
      const { data } = editing ? await api.put(`/${base}/${id}`, fd, { headers: { "Content-Type": "multipart/form-data" } })
        : await api.post(`/${base}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      if (editing) navigate(`/admin/${base}/${id}`);
      else {
        const parts = [];
        if (Number(form.admissionFee) > 0) parts.push(`Admission fee ${inr(form.admissionFee)}`);
        if (Number(form.totalFee) > 0) parts.push(`Total fee ${inr(form.totalFee)}`);
        setCreds({ ...data.credentials, item: data.item, note: parts.length ? `Fees added to this student: ${parts.join(" + ")}. Record payments from the Fees page.` : undefined });
      }
    } catch (err) { setError(getErrorMessage(err)); } finally { setSaving(false); }
  };

  if (loading) return <Loader />;
  const preview = photo ? URL.createObjectURL(photo) : null;
  const field = (name, label, props = {}) => (
    <label className={props.wide ? "span-2" : ""}>{label}
      <input name={name} value={form[name] ?? ""} onChange={change} {...props} />
    </label>
  );

  return (
    <div>
      <div className="back-row"><Link to={`/admin/${base}`}>← Back to {base}</Link></div>
      <section className="panel">
        <div className="panel-heading"><div><h3>{editing ? `Edit ${type}` : `Register new ${type}`}</h3>
          <p>{editing ? "Update the details below." : "A unique ID and temporary password are generated automatically after saving."}</p></div></div>
        <form className="form-card" onSubmit={submit}>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-grid">
            {field("name", "Full name *", { required: true, placeholder: "Full name" })}
            {isStudent ? <>
              <label>Class *<select name="classNo" value={form.classNo} onChange={change} required><option value="">Select class</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></label>
              <label>Section *<select name="section" value={form.section} onChange={change} required>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select></label>
              {Number(form.classNo) >= 11 && <label>Stream<select name="stream" value={form.stream} onChange={change}><option value="">Select stream</option><option>Science</option><option>Commerce</option><option>Arts</option></select></label>}
              {field("rollNo", "Roll number", { placeholder: "e.g. 12" })}
              {field("admissionYear", "Admission year", { type: "number", min: 2000, max: 2100 })}
            </> : <>
              {field("designation", "Designation", { placeholder: "e.g. PGT, TGT, PRT" })}
              {field("mainSubject", "Main subject", { placeholder: "e.g. Mathematics" })}
              {field("qualification", "Qualification", { placeholder: "e.g. M.Sc, B.Ed" })}
              {field("joiningYear", "Joining year", { type: "number", min: 1990, max: 2100 })}
            </>}
            {field("fatherName", isStudent ? "Father's name" : "Father's / Husband's name")}
            {isStudent && field("motherName", "Mother's name")}
            <label>Gender<select name="gender" value={form.gender} onChange={change}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></label>
            {field("dob", "Date of birth", { type: "date" })}
            {field("phone", "Phone (10 digits)", { inputMode: "numeric", maxLength: 10, placeholder: "9876543210" })}
            <label className="span-2">Address<textarea name="address" value={form.address ?? ""} onChange={change} placeholder="Full address" /></label>
            {!editing && isStudent && <>
              <div className="span-2" style={{ borderTop: "1px solid #eef1f7", paddingTop: 14, marginTop: 4 }}>
                <b style={{ fontSize: 13 }}>Fee details (optional)</b>
                <p className="muted" style={{ margin: "4px 0 0" }}>These are added to the student's fee record. You can record full or partial payments later from the Fees page.</p>
              </div>
              {field("admissionFee", "Admission fee (₹)", { type: "number", min: 0, placeholder: "e.g. 5000" })}
              {field("totalFee", "Total fee (₹)", { type: "number", min: 0, placeholder: "e.g. 36000" })}
              {field("feeDueDate", "Total fee due date", { type: "date" })}
              <div style={{ alignSelf: "end", paddingBottom: 10 }}><small className="muted">Total payable</small><div><b style={{ fontSize: 18 }}>{inr((Number(form.admissionFee) || 0) + (Number(form.totalFee) || 0))}</b></div></div>
            </>}
            <label className="span-2">Photo (JPG/PNG, max 2 MB)
              <div className="photo-input">
                {preview ? <img className="avatar-img" src={preview} alt="" style={{ width: 64, height: 64, borderRadius: 16 }} /> : <Avatar person={existing || { name: form.name }} size={64} />}
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setPhoto(e.target.files[0] || null)} />
              </div></label>
          </div>
          <p className="muted" style={{ margin: "14px 0 0" }}>The ID card is generated automatically once photo, father's name, DOB, address and phone are filled (by admin or by the {type} later).</p>
          <div className="form-actions"><Link className="btn btn-light" to={`/admin/${base}`}>Cancel</Link>
            <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : `Register ${type}`}</button></div>
        </form>
      </section>
      {creds && <CredentialsModal credentials={creds} onClose={() => navigate(`/admin/${base}/${creds.item._id}`)} />}
    </div>
  );
}
