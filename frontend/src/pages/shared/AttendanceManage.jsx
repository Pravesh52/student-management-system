import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import { Async, Badge, Empty, ProgressBar, RoomSelect, Tabs, parseRoom } from "../../components/ui";
import Loader from "../../components/common/Loader";
import { todayISO } from "../../utils/validators";

function MarkTab({ rooms }) {
  const [room, setRoom] = useState(rooms[0] ? `${rooms[0].classNo}-${rooms[0].section}` : "");
  const [date, setDate] = useState(todayISO());
  const [rows, setRows] = useState(null);
  const [marked, setMarked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const { classNo, section } = parseRoom(room);

  useEffect(() => {
    if (!classNo || !section) { setRows(null); return; }
    setLoading(true); setMsg({ type: "", text: "" });
    api.get("/attendance/sheet", { params: { classNo, section, date } })
      .then((r) => { setRows(r.data.items); setMarked(r.data.marked); })
      .catch((e) => { setRows(null); setMsg({ type: "error", text: getErrorMessage(e) }); })
      .finally(() => setLoading(false));
  }, [classNo, section, date]);

  const setStatus = (i, status) => setRows(rows.map((r, idx) => (idx === i ? { ...r, status } : r)));
  const save = async () => {
    try {
      await api.post("/attendance", { classNo, section, date, records: rows.map((r) => ({ studentId: r.student._id, status: r.status })) });
      setMarked(true); setMsg({ type: "ok", text: "Attendance saved." });
    } catch (e) { setMsg({ type: "error", text: getErrorMessage(e) }); }
  };
  const counts = rows ? rows.reduce((c, r) => ({ ...c, [r.status]: c[r.status] + 1 }), { present: 0, absent: 0, leave: 0 }) : null;

  if (!rooms.length) return <Empty title="No class assigned" text="Ask the admin to assign you as class teacher to mark daily attendance." />;
  return (
    <div className="stack">
      <div className="inline-controls" style={{ margin: 0 }}>
        <RoomSelect rooms={rooms} value={room} onChange={setRoom} />
        <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
        {rows && <button className="btn btn-light" onClick={() => setRows(rows.map((r) => ({ ...r, status: "present" })))}>Mark all present</button>}
      </div>
      {msg.text && <div className={`alert ${msg.type === "ok" ? "alert-success" : "alert-error"}`} style={msg.type === "ok" ? { background: "#eaf8f1", color: "#2f9a6f", border: "1px solid #cfeedd" } : {}}>{msg.text}</div>}
      {loading && <Loader />}
      {rows && !loading && (rows.length ? <>
        <div className="row">{marked && <Badge tone="info">Already marked — saving will update it</Badge>}<Badge tone="ok">Present {counts.present}</Badge><Badge tone="bad">Absent {counts.absent}</Badge><Badge tone="warn">Leave {counts.leave}</Badge></div>
        <div className="table-scroll"><table><thead><tr><th>Roll</th><th>Student</th><th>ID</th><th>Status</th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={r.student._id}><td>{r.student.rollNo || i + 1}</td><td><b>{r.student.name}</b></td><td className="mono">{r.student.userId}</td>
              <td><div className="att-toggle">{["present", "absent", "leave"].map((s) => <button key={s} className={r.status === s ? `on-${s}` : ""} onClick={() => setStatus(i, s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}</div></td></tr>))}</tbody></table></div>
        <div><button className="btn btn-primary" onClick={save}>Save attendance</button></div>
      </> : <Empty title="No students in this class" />)}
    </div>
  );
}

function ReportTab({ rooms }) {
  const [room, setRoom] = useState("");
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const { classNo, section } = parseRoom(room);
  const q = useApi(classNo && section ? "/attendance/report" : null, { classNo, section, month });
  return (
    <div className="stack">
      <div className="inline-controls" style={{ margin: 0 }}><RoomSelect rooms={rooms} value={room} onChange={setRoom} /><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></div>
      {!room ? <Empty title="Select a class to see the monthly report" /> :
        <Async q={q}>{({ items, workingDays }) => items.length ? <>
          <small className="muted">Working days recorded this month: <b>{workingDays}</b></small>
          <div className="table-scroll"><table><thead><tr><th>Student</th><th>Present</th><th>Absent</th><th>Leave</th><th style={{ minWidth: 160 }}>Attendance</th></tr></thead>
            <tbody>{items.map((r) => (
              <tr key={r.student._id}><td><b>{r.student.name}</b><small className="cell-sub">{r.student.userId}</small></td><td>{r.present}</td><td>{r.absent}</td><td>{r.leave}</td>
                <td>{r.total ? <div className="row" style={{ flexWrap: "nowrap" }}><div style={{ flex: 1 }}><ProgressBar percent={r.percent} /></div><b style={{ width: 38 }}>{r.percent}%</b></div> : "—"}</td></tr>))}</tbody></table></div>
        </> : <Empty title="No students in this class" />}</Async>}
    </div>
  );
}

export default function AttendanceManage() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const [tab, setTab] = useState("mark");
  const all = useApi("/academics/classrooms");
  const mine = useApi(isAdmin ? null : "/academics/my-load");
  const markRooms = isAdmin ? all.data?.items : mine.data?.classTeacherOf;
  const ready = all.data && (isAdmin || mine.data);

  return (
    <section className="panel">
      <Tabs value={tab} onChange={setTab} tabs={[["mark", "Mark attendance"], ["report", "Monthly report"]]} />
      {!ready ? (all.error ? <div className="alert alert-error">{all.error}</div> : <Loader />) :
        tab === "mark" ? <MarkTab rooms={markRooms || []} /> : <ReportTab rooms={all.data.items} />}
    </section>
  );
}
