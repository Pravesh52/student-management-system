import { useState } from "react";
import { Printer } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { Async, Empty, Tabs, CLASS_OPTIONS, SECTION_OPTIONS } from "../../components/ui";
import { IdCard } from "../../components/idcard/IdCard";

export default function IdCards() {
  const [type, setType] = useState("student");
  const [f, setF] = useState({ classNo: "", section: "" });
  const q = useApi(type === "student" ? "/students" : "/teachers", { limit: 200, status: "active", ...(type === "student" ? f : {}) });

  return (
    <section className="panel">
      <Tabs value={type} onChange={setType} tabs={[["student", "Student ID cards"], ["teacher", "Teacher ID cards"]]} />
      <div className="inline-controls no-print">
        {type === "student" && <>
          <select value={f.classNo} onChange={(e) => setF({ ...f, classNo: e.target.value })}><option value="">All classes</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
          <select value={f.section} onChange={(e) => setF({ ...f, section: e.target.value })}><option value="">All sections</option>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select></>}
        <button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} /> Print all cards</button>
      </div>
      <Async q={q}>{({ items }) => {
        const ready = items.filter((p) => p.profileComplete);
        const missing = items.filter((p) => !p.profileComplete);
        return <div className="stack">
          {ready.length ? <div className="print-area"><div className="idcard-grid">{ready.map((p) => <IdCard key={p._id} person={p} type={type} />)}</div></div>
            : <Empty title="No ID cards ready" text="A card is generated automatically when a profile is 100% complete." />}
          {missing.length > 0 && <div className="no-print"><h4 style={{ margin: "10px 0" }}>Profile incomplete ({missing.length})</h4>
            <div className="table-scroll"><table><thead><tr><th>Name</th><th>ID</th><th>Missing</th></tr></thead>
              <tbody>{missing.map((p) => <tr key={p._id}><td>{p.name}</td><td className="mono">{p.userId}</td><td>{p.missingFields.join(", ")}</td></tr>)}</tbody></table></div></div>}
        </div>;
      }}</Async>
    </section>
  );
}
