import React, { useState } from "react";

function QuoteForm({ item, onSave, back }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      await onSave(item.id, {
        cents: Math.round(Number(form.get("total")) * 100),
        followup: form.get("followup"), status: form.get("status")
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  return <>
    <button className="link" onClick={back}>Back to request inbox</button>
    <h1>{item.company}</h1>
    <div className="mt-5 grid items-start gap-6 md:grid-cols-2">
      <section className="panel space-y-2">
        <h2>Request details</h2><p>{item.quantity} × {item.style}</p>
        <p>{item.length} × {item.width} × {item.height} mm</p>
        <p>Delivery deadline · {item.deadline}</p><p>{item.email}</p>
        {item.notes && <p>Print requirements · {item.notes}</p>}
      </section>
      <form className="panel space-y-4" onSubmit={submit}>
        <h2>Sales quote</h2>
        <label>Quote total (USD)<input type="number" name="total" required step=".01" min=".01" max="20000000"
          defaultValue={item.cents ? (item.cents / 100).toFixed(2) : ""}/></label>
        <label>Follow-up date<input type="date" name="followup" required defaultValue={item.followup || ""}/></label>
        <label>Status<select name="status" defaultValue={item.status === "New" ? "Quoted" : item.status}>
          <option>Quoted</option><option>Won</option><option>Lost</option>
        </select></label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={saving}>{saving ? "Saving…" : "Save quote"}</button>
      </form>
    </div>
  </>;
}

export default function SalesDashboard({ requests, onSave, clearNotice }) {
  const [selectedId, setSelectedId] = useState(null);
  const item = requests?.find(row => row.id === selectedId);
  if (item) return <QuoteForm item={item} onSave={onSave} back={() => {setSelectedId(null); clearNotice();}}/>;
  return <>
    <h1>Sales dashboard</h1><p className="intro">Open a request to price the order and schedule your follow-up.</p>
    <section className="panel"><h2>Request inbox</h2>
      {!requests ? <p>Loading requests…</p> : <div className="overflow-x-auto">
        <table><thead><tr><th>Buyer</th><th>Boxes</th><th>Delivery</th><th>Follow-up</th><th>Status</th><th>Details</th></tr></thead>
          <tbody>{requests.map(row => <tr key={row.id}>
            <td><strong>{row.company}</strong>{!!row.sample && <small>Sample</small>}<p>{row.style}</p></td>
            <td>{row.quantity}</td><td>{row.deadline}</td><td>{row.followup || "—"}</td>
            <td><span className="status">{row.status}</span></td>
            <td><button className="link" aria-label={"Open " + row.company} onClick={() => {setSelectedId(row.id); clearNotice();}}>Open</button></td>
          </tr>)}</tbody>
        </table>{requests.length === 0 && <p>No requests yet.</p>}
      </div>}
    </section>
  </>;
}
