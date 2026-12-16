import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import { Async } from "../../components/ui";
import { AttendanceSummary } from "../../components/ui/Views";
import { todayISO } from "../../utils/validators";

export default function MyAttendance() {
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const q = useApi("/attendance/my", { month });
  return (
    <Async q={q}>{({ overall, month: m }) => (
      <div className="stack">
        <section className="panel"><div className="panel-heading"><div><h3>Overall attendance</h3><p>Since the start of the session</p></div></div><AttendanceSummary summary={overall} /></section>
        <section className="panel"><div className="panel-heading"><div><h3>Monthly view</h3></div><input className="ctl" type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></div>
          <AttendanceSummary summary={m} days={m.days} /></section>
      </div>
    )}</Async>
  );
}
