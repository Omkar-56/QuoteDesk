import { Router } from "express";

const columns =
  "id, subject, category, description, status, created_at, updated_at, sample_key IS NOT NULL AS sample";
const categories = ["Account", "Billing", "Technical", "General"];
const validText = (text, limit) =>
  typeof text === "string" && text.trim().length > 0 && text.length <= limit;

export function ticketRoutes(db) {
  const router = Router();
  router.get("/", async (req, res) => {
    const query = () =>
      db.query(
        `SELECT ${columns} FROM tickets WHERE workspace=$1 ORDER BY updated_at DESC, id DESC`,
        [req.workspace],
      );
    let result = await query();
    if (!result.rows.length) {
      await db.query(
        `INSERT INTO tickets (workspace,subject,category,description,sample_key)
        VALUES ($1,'Update my billing email','Billing','I would like future invoices sent to a different email address. How can I change it?','billing'),
               ($1,'Trouble signing in on mobile','Account','I can sign in on my laptop, but the mobile sign-in screen keeps reloading.','mobile')
        ON CONFLICT (workspace,sample_key) DO NOTHING`,
        [req.workspace],
      );
      result = await query();
    }
    res.json(result.rows);
  });

  router.post("/", async (req, res) => {
    const { subject, category, description } = req.body || {};
    if (
      !validText(subject, 120) ||
      !categories.includes(category) ||
      !validText(description, 3000)
    )
      return res
        .status(422)
        .json({
          error: "Enter a subject, choose a category and describe the issue.",
        });
    const { rows } = await db.query(
      `INSERT INTO tickets (workspace,subject,category,description)
      VALUES ($1,$2,$3,$4) RETURNING ${columns}`,
      [req.workspace, subject.trim(), category, description.trim()],
    );
    res.status(201).json(rows[0]);
  });

  router.param("id", (req, res, next, id) => {
    if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647)
      return res.status(404).json({ error: "Ticket not found." });
    next();
  });

  router.get("/:id", async (req, res) => {
    const { rows } = await db.query(
      `SELECT ${columns} FROM tickets WHERE id=$1 AND workspace=$2`,
      [req.params.id, req.workspace],
    );
    if (!rows.length)
      return res.status(404).json({ error: "Ticket not found." });
    const messages = await db.query(
      "SELECT id,author,body,created_at FROM ticket_messages WHERE ticket_id=$1 ORDER BY id",
      [req.params.id],
    );
    res.json({ ...rows[0], messages: messages.rows });
  });

  // Both roles are available inside each visitor's isolated portfolio demo.
  router.post("/:id/messages", async (req, res) => {
    const { author, body, resolve = false } = req.body || {};
    if (
      !["Customer", "Support agent"].includes(author) ||
      !validText(body, 3000) ||
      typeof resolve !== "boolean" ||
      (resolve && author !== "Support agent")
    )
      return res
        .status(422)
        .json({
          error: "Enter a valid reply. Only an agent can resolve a ticket.",
        });
    const { rows } = await db.query(
      `WITH changed AS (
      UPDATE tickets SET updated_at=now(), status=CASE WHEN $3 THEN 'Resolved'
        WHEN $4='Support agent' THEN 'In progress' ELSE status END
      WHERE id=$1 AND workspace=$2 AND status <> 'Resolved' RETURNING id
    ) INSERT INTO ticket_messages(ticket_id,author,body)
      SELECT id,$4,$5 FROM changed RETURNING id`,
      [req.params.id, req.workspace, resolve, author, body.trim()],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({
          error: "This ticket is closed or unavailable. Refresh the inbox.",
        });
    res.status(201).json(rows[0]);
  });
  return router;
}
