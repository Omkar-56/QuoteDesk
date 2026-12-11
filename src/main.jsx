import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { PackageOpen } from "lucide-react";
import BuyerForm from "./BuyerForm";
import SalesDashboard from "./SalesDashboard";
import "./style.css";

async function request(path = "", method = "GET", data) {
  const response = await fetch("/api/requests" + path, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function App() {
  const [page, setPage] = useState("Buyer portal");
  const [requests, setRequests] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      setRequests(await request());
      setLoadError("");
    } catch {
      setLoadError("Could not load your workspace.");
    }
  }
  useEffect(() => { load(); }, []);

  async function submitRequest(form) {
    const { id } = await request("", "POST", form);
    setRequests(current => [{ ...form, id, status: "New" }, ...current]);
    setNotice("Request submitted for " + form.company + ".");
    setPage("Sales dashboard");
    window.scrollTo(0, 0);
  }

  async function saveQuote(id, quote) {
    await request("/" + id + "/quote", "PUT", quote);
    setRequests(current => current.map(row => row.id === id ? { ...row, ...quote } : row));
    setNotice("Quote saved.");
  }

  return <>
    <header className="bg-slate-900 text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-3 px-5 py-4">
        <span className="flex items-center gap-2 text-2xl font-bold"><PackageOpen className="text-orange-300"/>QuoteDesk</span>
        <nav className="flex gap-2">{["Buyer portal", "Sales dashboard"].map(name =>
          <button key={name} aria-current={page === name ? "page" : undefined}
            onClick={() => { setPage(name); setNotice(""); }}>{name}</button>
        )}</nav>
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-5 py-8">
      {loadError && <p role="alert">{loadError} <button onClick={load}>Retry</button></p>}
      {notice && <p role="status">{notice}</p>}
      {page === "Buyer portal"
        ? <BuyerForm onSubmit={submitRequest} ready={requests !== null}/>
        : <SalesDashboard requests={requests} onSave={saveQuote} clearNotice={() => setNotice("")}/>}
      <footer className="mt-8"><a href="https://github.com/Omkar-56/QuoteDesk">Source on GitHub</a></footer>
    </main>
  </>;
}
createRoot(document.getElementById("root")).render(<App/>);
