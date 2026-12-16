import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import { Async, Empty } from "../../components/ui";
import { NoteCard } from "../teacher/Notes";

export default function StudyMaterial() {
  const [subject, setSubject] = useState("");
  const q = useApi("/notes", { subject });
  const subjects = useApi("/academics/subjects");
  const names = [...new Set((subjects.data?.items || []).map((s) => s.name))];
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>Study material</h3><p>Notes and videos shared by your teachers.</p></div>
        <select className="ctl" value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">All subjects</option>{names.map((n) => <option key={n}>{n}</option>)}</select></div>
      <Async q={q}>{({ items }) => items.length ? <div style={{ display: "grid", gap: 12 }}>{items.map((n) => <NoteCard key={n._id} n={n} />)}</div> : <Empty title="No material yet" />}</Async>
    </section>
  );
}
