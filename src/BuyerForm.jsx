import React, { useState } from "react";
import { Drawing } from "./Drawing";

const defaults = { style: "Mailer box", quantity: 500, length: 240, width: 160, height: 80 };

export default function BuyerForm({ onSubmit, ready }) {
  const [spec, setSpec] = useState(defaults);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setError("");
    try {
      await onSubmit({ ...fields, ...spec });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return <>
    <h1>New packaging request</h1>
    <p className="intro">Send your box specifications and delivery deadline to the sales team.</p>
    <div className="grid items-start gap-6 md:grid-cols-[3fr_2fr]">
      <form className="panel space-y-5" onSubmit={submit}>
        <h2>Packaging specifications</h2>
        <label>Box style<select value={spec.style} onChange={e => setSpec({...spec, style:e.target.value})}>
          <option>Mailer box</option><option>Folding carton</option><option>Shipping box</option>
        </select></label>
        <label>Quantity<input type="number" required min="1" max="1000000" value={spec.quantity}
          onChange={e => setSpec({...spec, quantity:e.target.value === "" ? "" : Number(e.target.value)})}/></label>
        <fieldset><legend>Internal dimensions (mm)</legend><div className="grid grid-cols-3 gap-2">
          {["length","width","height"].map(key => <label key={key} className="capitalize">{key}
            <input type="number" required min="1" max="3000" value={spec[key]}
              onChange={e => setSpec({...spec, [key]:e.target.value === "" ? "" : Number(e.target.value)})}/>
          </label>)}
        </div></fieldset>
        <label>Delivery deadline<input name="deadline" type="date" required min={new Date().toISOString().slice(0,10)}/></label>
        <label>Print requirements (optional)<textarea name="notes" maxLength="1500" rows="2"/></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Company<input name="company" required maxLength="100" autoComplete="organization"/></label>
          <label>Contact email<input type="email" name="email" required maxLength="254" autoComplete="email"/></label>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={!ready || saving}>{saving ? "Submitting…" : "Submit request"}</button>
      </form>
      <aside className="panel md:sticky md:top-5">
        <h2>Specification preview</h2><div className="blueprint"><Drawing {...spec}/></div>
        <h3>{spec.style}</h3><p>{spec.quantity || "—"} boxes</p>
        <p>{[spec.length,spec.width,spec.height].map(value => value || "—").join(" × ")} mm</p>
      </aside>
    </div>
  </>;
}
