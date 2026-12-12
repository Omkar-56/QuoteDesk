import React, { useEffect, useState } from "react";
import { BookOpen, Package, RotateCcw, Feather } from "lucide-react";
import { api } from "./support";

function Login({ onSignedIn }) {
  const [signup, setSignup] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      onSignedIn(await api(signup ? "/signup" : "/login", fields));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header>
        <div className="header-inner">
          <div className="brand">
            <BookOpen />
            Folio Supply
          </div>
          <span className="store-label">Customer care</span>
        </div>
      </header>
      <main className="account-page">
        <section className="welcome">
          <div className="stationery" aria-hidden="true">
            <div className="notebook back-book" />
            <div className="notebook front-book">
              <Feather size={33} />
              <b>Folio</b>
            </div>
            <div className="pencil" />
          </div>
          <h1>Stationery support</h1>
          <p>
            Get help with your notebooks, pens and paper goods from Folio
            Supply.
          </p>
          <div className="services">
            <span>
              <Package size={16} />
              Order & delivery help
            </span>
            <span>
              <RotateCcw size={16} />
              Returns & replacements
            </span>
          </div>
        </section>
        <section className="account-form">
          <h2>{signup ? "Create a customer account" : "Sign in"}</h2>
          <p>
            {signup
              ? "Choose a username to track your order questions."
              : "Use your Folio Supply account to open your support inbox."}
          </p>
          <form key={signup ? "signup" : "login"} onSubmit={submit}>
            <label>
              Username
              <input
                name="username"
                autoComplete="username"
                required
                minLength={signup ? 3 : 1}
                maxLength={30}
                pattern={
                  signup ? "[a-zA-Z0-9][a-zA-Z0-9_\\-]{2,29}" : undefined
                }
              />
            </label>
            {signup && (
              <small>3–30 letters, digits, underscores or hyphens.</small>
            )}
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
                required
                minLength={signup ? 12 : 1}
                maxLength={128}
              />
            </label>
            {signup && <small>Use at least 12 characters.</small>}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
            </button>
          </form>
          <button
            className="account-link"
            disabled={busy}
            onClick={() => {
              setSignup(!signup);
              setError("");
            }}
          >
            {signup
              ? "Already have an account? Sign in"
              : "New customer? Create an account"}
          </button>
        </section>
      </main>
    </>
  );
}

export default function Account({ dashboard: Dashboard }) {
  const [user, setUser] = useState(undefined),
    [error, setError] = useState("");
  async function restore() {
    try {
      const result = await api("/session");
      setUser(result);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }
  useEffect(() => {
    restore();
    const expired = () => setUser(null);
    window.addEventListener("session-expired", expired);
    return () => window.removeEventListener("session-expired", expired);
  }, []);
  if (user === undefined)
    return (
      <main>
        {error ? (
          <p role="alert">
            {error} <button onClick={restore}>Retry</button>
          </p>
        ) : (
          <p>Opening support inbox…</p>
        )}
      </main>
    );
  return user ? (
    <Dashboard
      key={user.id}
      user={user}
      logout={async () => {
        await api("/logout", {});
        setUser(null);
      }}
    />
  ) : (
    <Login onSignedIn={setUser} />
  );
}
