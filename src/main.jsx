import Account from "./Account";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Mail,
  Inbox,
  CircleCheck,
  CircleDot,
  ChevronRight,
  Plus,
  LifeBuoy,
  Github,
  Layers,
  Headphones,
} from "lucide-react";
import TicketForm from "./TicketForm";
import TicketThread from "./TicketThread";
import { tickets, ticketNumber, formatDate } from "./support";
import "./style.css";

const priorityRank = { High: 0, Review: 1, Normal: 2, Low: 3 };

function Dashboard({ user, logout }) {
  const agent = user.role === "agent";
  const [rows, setRows] = useState(null),
    [active, setActive] = useState(null);
  const [filter, setFilter] = useState("All"),
    [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const detailPanel = useRef(null),
    version = useRef(0);
  async function load() {
    const current = version.current;
    try {
      const latest = await tickets();
      if (current !== version.current) return;
      setRows(latest);
      setActive(item => {
        if (!item) return null;
        const row = latest.find(row => row.id === item.id);
        return row ? { ...item, ...row } : null;
      });
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function open(id, scroll = true) {
    const current = ++version.current;
    try {
      const item = await tickets("/" + id);
      if (current !== version.current) return;
      setActive(item);
      setError("");
      setRows((old) =>
        old
          .map((row) => (row.id === id ? item : row))
          .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)),
      );
      if (scroll) focusPanel();
    } catch (err) {
      if (current === version.current) setError(err.message);
    }
  }
  useEffect(() => {
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, []);
  function focusPanel() {
    requestAnimationFrame(() => {
      if (window.innerWidth < 800)
        detailPanel.current?.scrollIntoView({ block: "start" });
      detailPanel.current?.focus({ preventScroll: true });
    });
  }
  function close() {
    version.current++;
    setActive(null);
    setNotice("");
  }
  function created(item) {
    version.current++;
    setRows((old) => [item, ...old]);
    setFilter("All");
    setActive({ ...item, messages: [] });
    setNotice("Ticket submitted.");
    focusPanel();
  }
  const visible = (rows || []).filter(
    (r) =>
      filter === "All" ||
      (filter === "Active" ? r.status !== "Resolved" : r.status === filter),
  );
  if (agent)
    visible.sort(
      (a, b) =>
        (a.status === "Resolved") - (b.status === "Resolved") ||
        (priorityRank[a.triage?.priority] ?? 1) - (priorityRank[b.triage?.priority] ?? 1) ||
        Date.parse(a.updated_at) - Date.parse(b.updated_at),
    );
  return (
    <>
      <header>
        <div className="header-inner">
          <a className="brand" href="/">
            <span>
              <Layers size={23} />
            </span>
            Folio Supply
          </a>
          <span className="store-label">
            {agent ? "Support team" : "Customer care"}
          </span>
          <a className="source" href="https://github.com/Omkar-56/QuoteDesk">
            <Github size={16} /> <span>Source code</span>
          </a>
          <button
            className="new"
            onClick={() => logout().catch((err) => setError(err.message))}
          >
            Sign out
          </button>
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <h1>{agent ? "Shared support queue" : "Your order support"}</h1>
            <p>
              {agent
                ? "Pick up an unassigned ticket to start helping the customer."
                : "Ask about a stationery order, a damaged notebook or returning a pen."}
            </p>
          </div>
          <div className="postmark" aria-hidden="true">
            <i />
            <b />
            <Mail size={52} strokeWidth={1.2} />
          </div>
        </div>
        {error && (
          <div role="alert">
            {error} <button onClick={load}>Retry</button>
          </div>
        )}
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        <div className="desk">
          <section className="paper inbox">
            <div className="inbox-title">
              <h2>
                <Inbox size={20} />
                {agent ? "Support queue" : "My tickets"}
              </h2>
              {agent && (
                <button className="new" onClick={load}>
                  Refresh queue
                </button>
              )}
              {!agent && (
                <button
                  className="new"
                  onClick={() => {
                    close();
                    focusPanel();
                  }}
                >
                  <Plus size={15} />
                  New ticket
                </button>
              )}
            </div>
            <div className="filters" aria-label="Filter tickets">
              {(agent
                ? ["All", "Open", "In progress", "Resolved"]
                : ["All", "Active", "Resolved"]
              ).map((name) => (
                <button
                  key={name}
                  aria-pressed={filter === name}
                  onClick={() => setFilter(name)}
                >
                  {name}
                </button>
              ))}
            </div>
            {!rows ? (
              <p className="empty">Loading tickets…</p>
            ) : !visible.length ? (
              <p className="empty">No tickets in this view.</p>
            ) : (
              visible.map((row) => (
                <button
                  className={
                    "ticket-row " + (row.id === active?.id ? "selected" : "")
                  }
                  onClick={() => {
                    setNotice("");
                    open(row.id);
                  }}
                  key={row.id}
                >
                  <div className="rowtop">
                    <span className="ticket-label">
                      <span className="mono">{ticketNumber(row.id)}</span>
                      {agent && row.triage && row.status !== "Resolved" && (
                        <span className="priority" data-level={row.triage.priority}>
                          {row.triage.priority === "Review" ? "Needs review" : row.triage.priority + " priority"}
                        </span>
                      )}
                    </span>
                    <span
                      className={
                        "badge " + (row.status === "Resolved" ? "resolved" : "")
                      }
                    >
                      {row.status === "Resolved" ? (
                        <CircleCheck size={12} />
                      ) : (
                        <CircleDot size={12} />
                      )}
                      {row.status}
                    </span>
                  </div>
                  <strong>{row.subject}</strong>
                  {agent && (row.assignee || row.status !== "Resolved") && (
                    <div className="assignment">
                      {row.assigned_to === user.id ? "Assigned to you" :
                        row.assignee ? "Assigned to " + row.assignee : "Unassigned"}
                    </div>
                  )}
                  <div className="rowfoot">
                    <span>
                      {row.category} · {formatDate(row.updated_at)}
                      {agent ? " · " + row.customer : ""}
                    </span>
                    <ChevronRight size={16} />
                  </div>
                </button>
              ))
            )}
          </section>
          <div ref={detailPanel} tabIndex="-1" className="detail">
            {active ? (
              <TicketThread
                agent={agent}
                userId={user.id}
                key={active.id}
                ticket={active}
                onClose={close}
                onChange={open}
              />
            ) : agent ? (
              <section className="paper agent-empty">
                <Headphones size={28} />
                <h2>Select a ticket</h2>
                <p>
                  Open a ticket to see its conversation and who’s handling it.
                  High-priority tickets appear first, followed by requests that need review.
                </p>
              </section>
            ) : rows ? (
              <TicketForm onCreated={created} />
            ) : null}
          </div>
        </div>
        <footer>
          <LifeBuoy size={15} />
          Signed in as {user.username} · {agent ? "Support agent" : "Customer"}
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <Account dashboard={Dashboard} />,
);
