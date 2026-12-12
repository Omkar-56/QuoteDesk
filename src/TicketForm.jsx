import React, { useState } from "react";
import { PenLine } from "lucide-react";
import { tickets } from "./support";

export default function TicketForm({ onCreated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onCreated(
        await tickets(
          "",
          Object.fromEntries(new FormData(event.currentTarget)),
        ),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="paper composer" onSubmit={submit}>
      <h2>
        <PenLine size={19} />
        New ticket
      </h2>
      <label>
        Subject
        <input
          name="subject"
          placeholder="e.g. My sketchbook arrived damaged"
          required
          maxLength={120}
        />
      </label>
      <label>
        Category
        <select name="category" defaultValue="Delivery">
          {[
            "Delivery",
            "Damaged stationery",
            "Returns",
            "Product question",
            "Payment",
          ].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Order reference (optional)
        <input name="order_number" maxLength={40} placeholder="e.g. FS-1042" />
      </label>
      <label>
        Description
        <textarea
          name="description"
          placeholder="What happened? Include any details that could help."
          required
          maxLength={3000}
          rows={4}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? "Sending…" : "Submit ticket"}
      </button>
    </form>
  );
}
