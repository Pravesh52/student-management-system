import { useState } from "react";
import { Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Empty, Tabs, CLASS_OPTIONS, SECTION_OPTIONS } from "../../components/ui";

const useAction = (reload) => {
  const [error, setError] = useState("");
  const run = async (fn) => { setError(""); try { await fn(); reload(); } catch (e) { setError(getErrorMessage(e)); } };
  return [error, run];
};

function ClassesTab({ teachers }) {
  const q = useApi("/academics/classrooms");
  const [error, run] = useAction(q.reload);
  const [nf, setNf] = useState({ classNo: "", section: "A" });
  return (
    <div className="stack">
      {error && <div className="alert alert-error">{error}</div>}
      <form className="inline-controls" onSubmit={(e) => { e.preventDefault(); run(() => api.post("/academics/classrooms", nf)); }}>
        <select value={nf.classNo} onChange={(e) => setNf({ ...nf, classNo: e.target.value })} required><option value="">Class</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
        <select value={nf.section} onChange={(e) => setNf({ ...nf, section: e.target.value })}>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn btn-primary">Add class</button>
        <small className="muted" style={{ margin: 0 }}>Classes are also created automatically when you register a student.</small>
      </form>
      <Async q={q}>{({ items }) => items.length ? <div className="table-scroll"><table><thead><tr><th>Class</th><th>Students</th><th>Class teacher</th><th /></tr></thead>
        <tbody>{items.map((r) => (
          <tr key={r._id}><td><b>Class {r.classNo}-{r.section}</b></td><td>{r.studentCount}</td>
            <td><select className="ctl" style={{ height: 34, border: "1px solid #e9edf3", borderRadius: 8, padding: "0 8px" }} value={r.classTeacher?._id || ""}
              onChange={(e) => run(() => api.put(`/academics/classrooms/${r._id}`, { classTeacher: e.target.value }))}>
              <option value="">— Not assigned —</option>{teachers.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.userId})</option>)}</select></td>
            <td><div className="row-actions"><button title="Delete" onClick={() => window.confirm(`Delete class ${r.classNo}-${r.section}?`) && run(() => api.delete(`/academics/classrooms/${r._id}`))}><Trash2 size={15} /></button></div></td></tr>))}</tbody></table></div>
        : <Empty title="No classes yet" text="Add a class above or register a student." />}</Async>
    </div>
  );
}

function SubjectsTab({ teachers }) {
  const [classNo, setClassNo] = useState("");
  const q = useApi("/academics/subjects", { classNo });
  const [error, run] = useAction(q.reload);
  const [nf, setNf] = useState({ name: "", classNo: "", teacher: "" });
  return (
    <div className="stack">
      {error && <div className="alert alert-error">{error}</div>}
      <form className="inline-controls" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.post("/academics/subjects", nf); setNf({ ...nf, name: "" }); }); }}>
        <input value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} placeholder="Subject name (e.g. Maths)" required />
        <select value={nf.classNo} onChange={(e) => setNf({ ...nf, classNo: e.target.value })} required><option value="">Class</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
        <select value={nf.teacher} onChange={(e) => setNf({ ...nf, teacher: e.target.value })}><option value="">Teacher (optional)</option>{teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select>
        <button className="btn btn-primary">Add subject</button>
      </form>
      <div className="inline-controls"><small className="muted" style={{ margin: 0 }}>Show:</small>
        <select value={classNo} onChange={(e) => setClassNo(e.target.value)}><option value="">All classes</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></div>
      <Async q={q}>{({ items }) => items.length ? <div className="table-scroll"><table><thead><tr><th>Class</th><th>Subject</th><th>Teacher</th><th /></tr></thead>
        <tbody>{items.map((s) => (
          <tr key={s._id}><td>Class {s.classNo}</td><td><b>{s.name}</b></td>
            <td><select style={{ height: 34, border: "1px solid #e9edf3", borderRadius: 8, padding: "0 8px" }} value={s.teacher?._id || ""}
              onChange={(e) => run(() => api.put(`/academics/subjects/${s._id}`, { teacher: e.target.value }))}>
              <option value="">— Not assigned —</option>{teachers.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.userId})</option>)}</select></td>
            <td><div className="row-actions"><button title="Delete" onClick={() => window.confirm(`Delete subject ${s.name}?`) && run(() => api.delete(`/academics/subjects/${s._id}`))}><Trash2 size={15} /></button></div></td></tr>))}</tbody></table></div>
        : <Empty title="No subjects" text="Add subjects and assign teachers. A teacher can give homework, notes and marks only for assigned subjects." />}</Async>
    </div>
  );
}

export default function Classes() {
  const [tab, setTab] = useState("classes");
  const t = useApi("/teachers", { limit: 200, status: "active" });
  const teachers = t.data?.items || [];
  return (
    <section className="panel">
      <Tabs value={tab} onChange={setTab} tabs={[["classes", "Classes & Class Teachers"], ["subjects", "Subjects & Teachers"]]} />
      {tab === "classes" ? <ClassesTab teachers={teachers} /> : <SubjectsTab teachers={teachers} />}
    </section>
  );
}
