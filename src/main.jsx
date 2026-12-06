import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  PackageOpen,
  Package,
  Box,
  Layers3,
  LayoutDashboard,
  FilePlus2,
  Check,
  ClipboardList,
  Ruler,
  CalendarDays,
  Building2,
  FlaskConical,
  ScanLine,
  ChevronRight,
  ArrowLeft,
  Send,
} from "lucide-react";
import { Drawing } from "./Drawing";
import "./style.css";
const options = [
  ["Mailer box", PackageOpen, "Self-locking lid"],
  ["Folding carton", Layers3, "Lightweight board"],
  ["Shipping box", Package, "Corrugated case"],
];
const initial = {
  style: "Mailer box",
  quantity: 500,
  length: 240,
  width: 160,
  height: 80,
  deadline: "",
  notes: "",
  company: "",
  email: "",
};
const today = () => new Date().toISOString().slice(0, 10);
const displayDate = (d) =>
  d
    ? new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(d))
    : "Pending";
async function api(path, method = "GET", data) {
  const res = await fetch("/api/requests" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "Could not save. Try again.");
  return json;
}
function Field({ label, unit, ...props }) {
  return (
    <label className="field">
      {label}
      <span>
        <input required {...props} />
        {unit && <i>{unit}</i>}
      </span>
    </label>
  );
}
function Group({ Icon, title, children }) {
  return (
    <section className="group">
      <h2>
        <Icon size={20} />
        {title}
      </h2>
      {children}
    </section>
  );
}
function App() {
  const [page, go] = useState("buyer"),
    [data, set] = useState(initial),
    [rows, list] = useState([]),
    [ready, setReady] = useState(false),
    [err, error] = useState(""),
    [busy, working] = useState(false),
    [active, select] = useState(null),
    [notice, msg] = useState(""),
    [filter, filterBy] = useState("All");
  async function load() {
    try {
      list(await api(""));
      setReady(true);
      error("");
    } catch {
      error("Could not load the workspace. Please retry.");
    }
  }
  useEffect(() => {
    load();
  }, []);
  function nav(target) {
    go(target);
    select(null);
    error("");
    msg("");
    window.scrollTo(0, 0);
  }
  function bind(k) {
    return {
      value: data[k],
      onChange: (e) => set({ ...data, [k]: e.target.value }),
    };
  }
  async function submit(e) {
    e.preventDefault();
    working(true);
    error("");
    try {
      const r = { ...data };
      for (const k of ["quantity", "length", "width", "height"])
        r[k] = Number(r[k]);
      const saved = await api("", "POST", r);
      list((current) => [
        { ...r, ...saved, status: "New", sample: 0 },
        ...current,
      ]);
      nav("sales");
      filterBy("All");
      msg("Request submitted for " + r.company + ".");
      set(initial);
    } catch (e) {
      error(e.message);
    } finally {
      working(false);
    }
  }
  const item = rows.find((r) => r.id === active);
  return (
    <>
      <header>
        <div className="bar">
          <a
            href="#buyer"
            onClick={(e) => {
              e.preventDefault();
              nav("buyer");
            }}
            className="brand"
          >
            <span>
              <PackageOpen size={26} />
            </span>
            QuoteDesk
          </a>
          <nav>
            {[
              ["buyer", FilePlus2, "Buyer portal"],
              ["sales", LayoutDashboard, "Sales dashboard"],
            ].map(([key, Icon, label]) => (
              <button
                aria-current={page === key ? "page" : undefined}
                className={page === key ? "current" : ""}
                key={key}
                onClick={() => nav(key)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          <span className="demo">
            <FlaskConical size={15} />
            Demo workspace
          </span>
        </div>
      </header>
      <main>
        <div className="crumb">
          Workspace <ChevronRight size={13} />
          {page === "buyer" ? "Buyer portal" : "Sales dashboard"}
        </div>
        <h1>
          {page === "buyer"
            ? "New packaging request"
            : item
              ? item.company
              : "Sales dashboard"}
        </h1>
        <p className="intro">
          {page === "buyer"
            ? "Specify your custom boxes and send a quote request to the sales team."
            : item
              ? "Review the packaging specifications and manage the quote."
              : "Review packaging requests, prepare quotes, and track follow-ups."}
        </p>
        {err && (
          <div role="alert" className="alert">
            {err} {!ready && <button onClick={load}>Retry</button>}
          </div>
        )}
        {notice && (
          <div role="status" className="notice">
            <Check size={18} />
            {notice}
          </div>
        )}
        {page === "buyer" ? (
          <div className="layout">
            <form onSubmit={submit} className="panel form">
              <Group Icon={Box} title="Packaging specifications">
                <fieldset>
                  <legend>Box style</legend>
                  <div className="types">
                    {options.map(([name, Icon, sub]) => (
                      <label
                        className={
                          "type " + (data.style === name ? "selected" : "")
                        }
                        key={name}
                      >
                        <input
                          type="radio"
                          name="style"
                          checked={data.style === name}
                          onChange={() => set({ ...data, style: name })}
                        />
                        <Icon size={27} strokeWidth={1.5} />
                        <strong>{name}</strong>
                        <small>{sub}</small>
                        <b aria-hidden>
                          {data.style === name && <Check size={11} />}
                        </b>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field
                  label="Quantity"
                  type="number"
                  unit="boxes"
                  min="1"
                  max="1000000"
                  {...bind("quantity")}
                />
                <div className="dimtitle">
                  Box dimensions <small>Internal measurements</small>
                </div>
                <div className="dimensions">
                  {["length", "width", "height"].map((k) => (
                    <Field
                      key={k}
                      label={k[0].toUpperCase() + k.slice(1)}
                      type="number"
                      min="1"
                      max="3000"
                      unit="mm"
                      {...bind(k)}
                    />
                  ))}
                </div>
              </Group>
              <Group Icon={CalendarDays} title="Delivery & print">
                <Field
                  label="Delivery deadline"
                  type="date"
                  min={today()}
                  {...bind("deadline")}
                />
                <label className="field">
                  Print requirements <small>Optional</small>
                  <textarea
                    maxLength={1500}
                    placeholder="Ink colours, artwork or finishing details"
                    {...bind("notes")}
                  />
                </label>
              </Group>
              <Group Icon={Building2} title="Buyer details">
                <div className="two">
                  <Field
                    label="Company"
                    autoComplete="organization"
                    maxLength={100}
                    {...bind("company")}
                  />
                  <Field
                    label="Contact email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    {...bind("email")}
                  />
                </div>
              </Group>
              <footer>
                <button className="primary" disabled={!ready || busy}>
                  <Send size={16} />
                  {busy ? "Submitting…" : "Submit request"}
                </button>
              </footer>
            </form>
            <aside className="panel preview">
              <div className="previewhead">
                <ScanLine size={19} />
                <h2>Specification preview</h2>
              </div>
              <div className="blueprint">
                <span className="drawinglabel">ISOMETRIC VIEW</span>
                <Drawing {...data} />
                <span className="drawingfoot">SCHEMATIC · MM</span>
              </div>
              <div className="spec">
                <div className="spechead">
                  <span className="swatch" />
                  <div>
                    <h3>{data.style}</h3>
                    <p>Custom printed packaging</p>
                  </div>
                </div>
                <dl>
                  {[
                    [
                      "Quantity",
                      (Number(data.quantity) || 0).toLocaleString() + " boxes",
                    ],
                    [
                      "Dimensions",
                      [
                        data.length || "—",
                        data.width || "—",
                        data.height || "—",
                      ].join(" × ") + " mm",
                    ],
                    ["Delivery deadline", displayDate(data.deadline)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="previewnote">
                <Ruler size={15} />
                Preview updates with your specifications.
              </div>
            </aside>
          </div>
        ) : item ? (
          <Detail
            key={item.id}
            item={item}
            back={() => select(null)}
            save={async (data) => {
              await api("/" + item.id + "/quote", "PUT", data);
              list(rows.map((r) => (r.id === item.id ? { ...r, ...data } : r)));
              msg("Quote saved.");
            }}
          />
        ) : (
          <section className="panel orders">
            <div className="ordershead">
              <h2>
                <ClipboardList size={20} />
                Request inbox
              </h2>
              <select
                aria-label="Filter by status"
                value={filter}
                onChange={(e) => filterBy(e.target.value)}
              >
                {["All", "New", "Quoted", "Won", "Lost"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Buyer / packaging",
                      "Quantity",
                      "Deadline",
                      "Follow-up",
                      "Status",
                      "",
                    ].map((x, i) => (
                      <th key={i}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .filter((r) => filter === "All" || r.status === filter)
                    .map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.company}</strong>
                          {!!r.sample && <small>Sample</small>}
                          <div>{r.style}</div>
                        </td>
                        <td>{r.quantity.toLocaleString()}</td>
                        <td>{displayDate(r.deadline)}</td>
                        <td>{r.followup ? displayDate(r.followup) : "—"}</td>
                        <td>
                          <span className="status">{r.status}</span>
                        </td>
                        <td>
                          <button
                            aria-label={"Open " + r.company}
                            onClick={() => {
                              select(r.id);
                              msg("");
                            }}
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {!rows.some((r) => filter === "All" || r.status === filter) && (
              <p className="empty">
                {ready ? "No requests in this view." : "Loading requests…"}
              </p>
            )}
          </section>
        )}
      </main>
      <div className="sourcefoot">
        <span>QuoteDesk</span>
        <a href="https://github.com/Omkar-56/QuoteDesk">Source on GitHub</a>
      </div>
    </>
  );
}
function Detail({ item, back, save }) {
  const [amount, total] = useState(
      item.cents ? (item.cents / 100).toFixed(2) : "",
    ),
    [date, follow] = useState(item.followup || ""),
    [status, stage] = useState(item.status === "New" ? "Quoted" : item.status),
    [err, error] = useState(""),
    [busy, work] = useState(false);
  return (
    <>
      <button className="back" onClick={back}>
        <ArrowLeft size={15} />
        Request inbox
      </button>
      <div className="layout">
        <section className="panel spec">
          <h2>Request details</h2>
          <dl>
            {[
              ["Packaging", item.style],
              ["Quantity", item.quantity + " boxes"],
              [
                "Dimensions",
                [item.length, item.width, item.height].join(" × ") + " mm",
              ],
              ["Delivery deadline", displayDate(item.deadline)],
              ["Contact", item.email],
              ["Print requirements", item.notes || "None specified"],
            ].map(([a, b]) => (
              <div key={a}>
                <dt>{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
          </dl>
        </section>
        <form
          className="panel quote"
          onSubmit={async (e) => {
            e.preventDefault();
            work(true);
            error("");
            try {
              await save({
                cents: Math.round(Number(amount) * 100),
                followup: date,
                status,
              });
            } catch (e) {
              error(e.message);
            } finally {
              work(false);
            }
          }}
        >
          <h2>Sales quote</h2>
          <Field
            label="Quote total (USD)"
            type="number"
            min=".01"
            max="20000000"
            step=".01"
            value={amount}
            onChange={(e) => total(e.target.value)}
          />
          <Field
            label="Follow-up date"
            type="date"
            value={date}
            onChange={(e) => follow(e.target.value)}
          />
          <label className="field">
            Status
            <select value={status} onChange={(e) => stage(e.target.value)}>
              {["Quoted", "Won", "Lost"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {err && <p role="alert">{err}</p>}
          <button disabled={busy} className="primary">
            Save quote
          </button>
        </form>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
