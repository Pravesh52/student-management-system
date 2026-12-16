import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { Async, Avatar, Badge, Empty, CLASS_OPTIONS, SECTION_OPTIONS } from "../../components/ui";

export default function PeopleList({ type }) {
  const isStudent = type === "student";
  const base = isStudent ? "students" : "teachers";
  const navigate = useNavigate();
  const [f, setF] = useState({ q: "", classNo: "", section: "", status: "", page: 1 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, page: k === "page" ? e.target.value : 1 });
  const q = useApi(`/${base}`, { ...f, limit: 15 });

  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>All {base} {q.data && <span className="count-chip">{q.data.total}</span>}</h3><p>Click a row to open profile, ID card and actions.</p></div>
        <Link to={`/admin/${base}/new`} className="btn btn-primary"><Plus size={16} /> Register {type}</Link></div>
      <div className="toolbar">
        <div className="search-field"><Search size={17} /><input value={f.q} onChange={set("q")} placeholder="Search by name or ID..." /></div>
        <div className="toolbar-right">
          {isStudent && <>
            <select value={f.classNo} onChange={set("classNo")}><option value="">All classes</option>{CLASS_OPTIONS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
            <select value={f.section} onChange={set("section")}><option value="">All sections</option>{SECTION_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select></>}
          <select value={f.status} onChange={set("status")}><option value="">All status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
      </div>
      <Async q={q}>{({ items, pages, page }) => items.length ? <>
        <div className="table-scroll"><table className="table-click"><thead><tr>
          <th>{isStudent ? "Student" : "Teacher"}</th><th>ID</th><th>{isStudent ? "Class" : "Designation"}</th><th>Phone</th><th>Profile</th><th>Status</th></tr></thead>
          <tbody>{items.map((p) => (
            <tr key={p._id} onClick={() => navigate(`/admin/${base}/${p._id}`)}>
              <td><div className="table-person"><Avatar person={p} /><div><b>{p.name}</b><small>{isStudent ? p.fatherName : p.mainSubject}</small></div></div></td>
              <td className="mono">{p.userId}</td>
              <td>{isStudent ? `${p.classNo}-${p.section}` : p.designation || "—"}</td>
              <td>{p.phone || "—"}</td>
              <td>{p.profileComplete ? <Badge tone="ok">Complete</Badge> : <Badge tone="warn">Incomplete</Badge>}</td>
              <td><Badge>{p.status}</Badge></td></tr>))}</tbody></table></div>
        <div className="spread" style={{ marginTop: 14 }}><small className="muted">Page {page} of {pages}</small>
          <div className="row"><button className="btn btn-light" disabled={page <= 1} onClick={() => setF({ ...f, page: page - 1 })}>Previous</button>
            <button className="btn btn-light" disabled={page >= pages} onClick={() => setF({ ...f, page: page + 1 })}>Next</button></div></div>
      </> : <Empty title={`No ${base} found`} text={`Register a ${type} to get started.`} />}</Async>
    </section>
  );
}
