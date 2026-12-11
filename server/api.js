import { ticketRoutes } from "./tickets.js";
import express from "express";
import { createHash, randomUUID } from "node:crypto";
import { day, integer, validDay, validateRequest } from "./validation.js";

export function createApp(db, { secureCookies = process.env.NODE_ENV === "production" } = {}) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  // Both demo screens share a workspace. Only the browser holds its secret.
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const token = req.headers.cookie?.match(/(?:^|; *)qd_session=([a-f0-9-]{36})(?:;|$)/)?.[1];
    if (!token && req.method !== "GET") {
      return res.status(401).json({ error: "Open the workspace first." });
    }
    const session = token || randomUUID();
    req.workspace = createHash("sha256").update(session).digest("hex");
    req.newSession = token ? null : session;
    if (!token) res.cookie("qd_session", session, {httpOnly:true, sameSite:"lax", secure:secureCookies, maxAge:30*86400000});
    next();
  });

  app.use("/api/tickets", ticketRoutes(db));

  async function insertRequest(workspace, request, sample = 0) {
    const id = randomUUID();
    const { company, email, style, quantity, length, width, height, deadline, notes } = request;
    await db.query(
      `INSERT INTO requests
        (id, workspace, company, email, style, quantity, length, width, height, deadline, notes, sample, created)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [id, workspace, company.trim(), email.trim(), style, quantity, length, width, height,
       deadline, notes.trim(), sample, new Date().toISOString()]
    );
    return id;
  }

  app.get("/api/requests", async (req, res) => {
    if (req.newSession) {
      await insertRequest(req.workspace, {
        company: "Moss Studio", email: "buyer@example.com", style: "Mailer box",
        quantity: 500, length: 240, width: 160, height: 80,
        deadline: day(14), notes: "Single-colour exterior print."
      }, 1);
      res.cookie("qd_session", req.newSession, {
        httpOnly: true, sameSite: "lax", secure: secureCookies,
        maxAge: 30 * 86400000
      });
    }
    const { rows } = await db.query(
      `SELECT r.id, r.company, r.email, r.style, r.quantity, r.length, r.width, r.height,
              r.deadline, r.notes, r.sample, q.cents, q.followup, COALESCE(q.status, 'New') AS status
       FROM requests r LEFT JOIN quotes q ON q.request_id = r.id
       WHERE r.workspace = $1 ORDER BY r.created DESC, r.id`, [req.workspace]
    );
    res.json(rows);
  });

  app.post("/api/requests", async (req, res) => {
    const error = validateRequest(req.body);
    if (error) return res.status(422).json({ error });
    const id = await insertRequest(req.workspace, req.body);
    res.status(201).json({ id });
  });

  app.put("/api/requests/:id/quote", async (req, res) => {
    const { cents, followup, status } = req.body || {};
    if (!integer(cents, 2000000000) || !validDay(followup) || !["Quoted","Won","Lost"].includes(status)) {
      return res.status(422).json({ error: "Enter a positive quote total, follow-up date and valid status." });
    }
    // Only a request in this workspace can supply the ID for a quote.
    const { rows } = await db.query(
      `INSERT INTO quotes (request_id, cents, followup, status)
       SELECT id, $1, $2, $3 FROM requests WHERE id = $4 AND workspace = $5
       ON CONFLICT (request_id) DO UPDATE
       SET cents = excluded.cents, followup = excluded.followup, status = excluded.status
       RETURNING request_id`, [cents, followup, status, req.params.id, req.workspace]
    );
    if (!rows.length) return res.status(404).json({ error: "Request not found." });
    res.json({ saved: true });
  });

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    if (status === 500) console.error(err.message);
    res.status(status).json({ error: status === 500 ? "Could not complete the request." : "Invalid request body." });
  });
  return app;
}

