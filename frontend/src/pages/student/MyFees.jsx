import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import { Async, Badge, Empty } from "../../components/ui";
import { FeeHistoryModal, FeeStatus } from "../../components/ui/Views";
import { formatDate, inr } from "../../utils/validators";

export default function MyFees() {
  const q = useApi("/fees/my");
  const [history, setHistory] = useState(null);
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>My fees</h3><p>Pay at the school office. If you pay part of a fee, the balance stays pending here.</p></div></div>
      <Async q={q}>{({ items, totals }) => <>
        <div className="row" style={{ marginBottom: 14 }}><Badge tone="warn">Pending {inr(totals.pending)}</Badge><Badge tone="ok">Paid {inr(totals.paid)}</Badge></div>
        {items.length ? <div className="table-scroll"><table><thead><tr><th>Fee</th><th>Total</th><th>Paid</th><th>Pending</th><th>Due date</th><th>Status</th><th /></tr></thead>
          <tbody>{items.map((f) => (
            <tr key={f._id}><td><b>{f.title}</b></td><td>{inr(f.amount)}</td><td style={{ color: "#2f9a6f", fontWeight: 700 }}>{inr(f.paid)}</td>
              <td style={{ color: f.remaining ? "#c98219" : "#9ba5b4", fontWeight: 700 }}>{inr(f.remaining)}</td><td>{formatDate(f.dueDate)}</td><td><FeeStatus fee={f} /></td>
              <td>{f.history.length > 0 && <button className="btn btn-light" onClick={() => setHistory(f)}>Payments & receipts</button>}</td></tr>))}</tbody></table></div> : <Empty title="No fee records" />}
        {history && <FeeHistoryModal fee={history} onClose={() => setHistory(null)} />}
      </>}</Async>
    </section>
  );
}
