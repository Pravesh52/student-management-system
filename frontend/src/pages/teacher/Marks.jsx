import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Empty } from "../../components/ui";
import Loader from "../../components/common/Loader";

export default function Marks() {
  const load = useApi("/academics/my-load");
  const rooms = useApi("/academics/classrooms");
  const meta = useApi("/marks/exams");
  const [subjectIdx, setSubjectIdx] = useState("");
  const [section, setSection] = useState("");
  const [exam, setExam] = useState("");
  const [maxMarks, setMaxMarks] = useState(100);
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const subjects = load.data?.subjects || [];
  const subject = subjects[subjectIdx];
  const sections = subject ? (rooms.data?.items || []).filter((r) => r.classNo === subject.classNo).map((r) => r.section) : [];

  useEffect(() => {
    if (!subject || !section || !exam) { setRows(null); return; }
    setLoading(true); setMsg({ type: "", text: "" });
    api.get("/marks/sheet", { params: { classNo: subject.classNo, section, subject: subject.name, exam } })
      .then((r) => { setRows(r.data.items); if (r.data.maxMarks) setMaxMarks(r.data.maxMarks); })
      .catch((e) => { setRows(null); setMsg({ type: "error", text: getErrorMessage(e) }); })
      .finally(() => setLoading(false));
  }, [subject, section, exam]);

  const save = async () => {
    try {
      const { data } = await api.post("/marks/bulk", { classNo: subject.classNo, section, subject: subject.name, exam, maxMarks, entries: rows.map((r) => ({ studentId: r.student._id, marks: r.marks })) });
      setMsg({ type: "ok", text: data.message });
    } catch (e) { setMsg({ type: "error", text: getErrorMessage(e) }); }
  };

  if (load.data && !subjects.length) return <section className="panel"><Empty title="No subjects assigned" text="Ask the admin to assign subjects to you in Classes & Subjects." /></section>;
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Marks entry</h3><p>Select subject, section and exam, then enter marks.</p></div></div>
      <div className="inline-controls">
        <select value={subjectIdx} onChange={(e) => { setSubjectIdx(e.target.value); setSection(""); }}><option value="">Subject & class</option>{subjects.map((s, i) => <option key={s._id} value={i}>{s.name} — Class {s.classNo}</option>)}</select>
        <select value={section} onChange={(e) => setSection(e.target.value)} disabled={!subject}><option value="">Section</option>{sections.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={exam} onChange={(e) => setExam(e.target.value)}><option value="">Exam</option>{(meta.data?.exams || []).map((x) => <option key={x}>{x}</option>)}</select>
        <label className="row" style={{ gap: 6, fontSize: 11 }}>Max marks <input type="number" min="1" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} style={{ width: 80 }} /></label>
      </div>
      {msg.text && <div className="alert" style={msg.type === "ok" ? { background: "#eaf8f1", color: "#2f9a6f", border: "1px solid #cfeedd" } : { background: "#fff1f1", color: "#c64e57" }}>{msg.text}</div>}
      {loading && <Loader />}
      {rows && !loading && (rows.length ? <>
        <div className="table-scroll"><table><thead><tr><th>Roll</th><th>Student</th><th>ID</th><th>Marks (out of {maxMarks})</th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={r.student._id}><td>{r.student.rollNo || i + 1}</td><td><b>{r.student.name}</b></td><td className="mono">{r.student.userId}</td>
              <td><input type="number" min="0" max={maxMarks} value={r.marks} onChange={(e) => setRows(rows.map((x, idx) => (idx === i ? { ...x, marks: e.target.value } : x)))} style={{ width: 90, height: 34, border: "1px solid #e9edf3", borderRadius: 8, padding: "0 8px" }} /></td></tr>))}</tbody></table></div>
        <div style={{ marginTop: 16 }}><button className="btn btn-primary" onClick={save}>Save marks</button> <small className="muted">Leave blank for absent / not yet taken.</small></div>
      </> : <Empty title="No students in this section" />)}
    </section>
  );
}
