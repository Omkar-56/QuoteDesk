import React, { useState } from "react";
import { MessageSquare, X } from "lucide-react";
import { tickets, formatDate, ticketNumber } from "./support";

export default function TicketThread({
  ticket,
  onClose,
  onChange,
  agent = false,
  userId,
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const mine = ticket.assigned_to === userId;
  async function claim() {
    setBusy(true);
    setError("");
    try {
      await tickets("/" + ticket.id + "/claim", {});
    } catch (err) {
      setError(err.message);
    } finally {
      await onChange(ticket.id, false);
      setBusy(false);
    }
  }
  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError("");
    try {
      await tickets("/" + ticket.id + "/messages", {
        body: fields.get("body"),

        resolve: fields.has("resolve"),
      });
      form.reset();
      await onChange(ticket.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="paper thread">
      <div className="threadbar">
        <span className="mono">Ticket {ticketNumber(ticket.id)}</span>
        <button aria-label="Close ticket details" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <h2>{ticket.subject}</h2>
      <p className="metadata">
        {ticket.category} · {ticket.status}
        {ticket.order_number && " · Order " + ticket.order_number}
      </p>
      {agent && ticket.triage && ticket.status !== "Resolved" && (
        <div className="triage">
          <div className="ticket-label">
            <strong>AI suggestion</strong>
            <span className="priority" data-level={ticket.triage.priority}>
              {ticket.triage.priority === "Review" ? "Needs review" : ticket.triage.priority + " priority"}
            </span>
          </div>
          <p><strong>{ticket.triage.topic}</strong> · {ticket.triage.action}</p>
        </div>
      )}
      {agent && ticket.status !== "Resolved" && (
        <div className="assignment-bar">
          {mine ? "Assigned to you" : ticket.assignee
            ? "Assigned to " + ticket.assignee + " · Read only"
            : <><span>Unassigned</span>
              <button className="primary" disabled={busy} onClick={claim}>
                {busy ? "Picking up…" : "Pick up ticket"}
              </button></>}
        </div>
      )}
      <div className="message">
        <strong>{ticket.customer} · Customer</strong>
        <time>{formatDate(ticket.created_at)}</time>
        <p>{ticket.description}</p>
      </div>
      {ticket.messages.map((m) => (
        <div
          key={m.id}
          className={
            "message " + (m.author === "Support agent" ? "agent-message" : "")
          }
        >
          <strong>
            {m.username} · {m.author}
          </strong>
          <time>{formatDate(m.created_at)}</time>
          <p>{m.body}</p>
        </div>
      ))}
      {ticket.status === "Resolved" ? (
        <p className="closed">This ticket has been resolved.</p>
      ) : agent && !mine ? null : (
        <form className="reply" onSubmit={send}>
          <label>
            {agent ? "Reply to customer" : "Add a reply"}
            <textarea name="body" required maxLength={3000} rows={3} />
          </label>
          {agent && (
            <label className="check">
              <input type="checkbox" name="resolve" />
              Resolve ticket with this reply
            </label>
          )}
          <button className="primary" disabled={busy}>
            <MessageSquare size={15} />
            {busy ? "Sending…" : "Send reply"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
