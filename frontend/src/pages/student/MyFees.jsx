import { useState } from "react";
import api from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { Async, Badge, Empty, Modal } from "../../components/ui";
import { ReceiptView } from "../../components/ui/Views";
import { formatDate, inr, isOverdue } from "../../utils/validators";

export default function MyFees() {
  const q = useApi("/fees/my");
  const [receipt, setReceipt] = useState(null);
  const openReceipt = async (f) => {
    const { data } = await api.get(`/fees/receipt/${f._id}`); setReceipt(data.item);
  };
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>My fees</h3><p>Pay at the school office. Your receipt appears here once the payment is recorded.</p></div></div>
      <Async q={q}>{({ items, totals }) => <>
        <div className="row" style={{ marginBottom: 14 }}><Badge tone="warn">Pending {inr(totals.pending)}</Badge><Badge tone="ok">Paid {inr(totals.paid)}</Badge></div>
        {items.length ? <div className="table-scroll"><table><thead><tr><th>Fee</th><th>Amount</th><th>Due date</th><th>Status</th><th /></tr></thead>
          <tbody>{items.map((f) => (
            <tr key={f._id}><td><b>{f.title}</b></td><td>{inr(f.amount)}</td><td>{formatDate(f.dueDate)}</td>
              <td>{f.status === "paid" ? <Badge tone="ok">Paid {formatDate(f.paidOn)}</Badge> : isOverdue(f.dueDate) ? <Badge tone="bad">Overdue</Badge> : <Badge tone="warn">Pending</Badge>}</td>
              <td>{f.status === "paid" && <button className="btn btn-light" onClick={() => openReceipt(f)}>Receipt</button>}</td></tr>))}</tbody></table></div> : <Empty title="No fee records" />}
        {receipt && <Modal title="Fee receipt" onClose={() => setReceipt(null)}><ReceiptView fee={receipt} /></Modal>}
      </>}</Async>
    </section>
  );
}
