import { Router } from "express";
import { triage } from "./triage.js";
const categories = [
  "Delivery",
  "Damaged stationery",
  "Returns",
  "Product question",
  "Payment",
];
const text = (value, max) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
export function ticketRoutes(db) {
  const router = Router();
  const select = `SELECT t.*, a.username AS customer, staff.username AS assignee
    FROM store_tickets t JOIN store_accounts a ON a.id=t.customer_id
    LEFT JOIN store_accounts staff ON staff.id=t.assigned_to`;
  router.get("/", async (req, res) => {
    const agent = req.user.role === "agent";
    const { rows } = await db.query(
      select +
        (agent ? "" : " WHERE customer_id=$1") +
        " ORDER BY t.updated_at DESC,t.id DESC",
      agent ? [] : [req.user.id],
    );
    if (agent) for (const row of rows) row.triage = triage(row);
    res.json(rows);
  });
  router.post("/", async (req, res) => {
    if (req.user.role !== "customer")
      return res.status(403).json({ error: "Only customers open requests." });
    const {
      subject,
      category,
      description,
      order_number = "",
    } = req.body || {};
    if (
      !text(subject, 120) ||
      !categories.includes(category) ||
      !text(description, 3000) ||
      typeof order_number !== "string" ||
      order_number.length > 40
    )
      return res
        .status(422)
        .json({
          error:
            "Check the subject, order reference, category and description.",
        });
    const { rows } = await db.query(
      `INSERT INTO store_tickets(customer_id,subject,category,order_number,description)
      VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [
        req.user.id,
        subject.trim(),
        category,
        order_number.trim(),
        description.trim(),
      ],
    );
    res.status(201).json({ ...rows[0], customer: req.user.username });
  });
  router.param("id", async (req, res, next, id) => {
    if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647)
      return res.sendStatus(404);
    const { rows } = await db.query(
      select + " WHERE t.id=$1 AND ($2 OR t.customer_id=$3)",
      [id, req.user.role === "agent", req.user.id],
    );
    if (!rows.length)
      return res.status(404).json({ error: "Ticket not found." });
    req.ticket = rows[0];
    next();
  });
  router.get("/:id", async (req, res) => {
    const { rows } = await db.query(
      `SELECT m.id,m.author,m.body,m.created_at,a.username FROM store_messages m
      JOIN store_accounts a ON a.id=m.sender_id WHERE ticket_id=$1 ORDER BY m.id`,
      [req.ticket.id],
    );
    if (req.user.role === "agent") req.ticket.triage = triage(req.ticket);
    res.json({ ...req.ticket, messages: rows });
  });
  router.post("/:id/claim", async (req, res) => {
    if (req.user.role !== "agent")
      return res.status(403).json({ error: "Only agents can pick up tickets." });

    // Check availability in the write so simultaneous pickups cannot overwrite each other.
    const { rows } = await db.query(
      `UPDATE store_tickets SET assigned_to=$2, status='In progress', updated_at=now()
       WHERE id=$1 AND assigned_to IS NULL AND status <> 'Resolved'
       RETURNING id, assigned_to`,
      [req.ticket.id, req.user.id],
    );
    if (rows.length) return res.json(rows[0]);
    if (req.ticket.assigned_to === req.user.id && req.ticket.status !== "Resolved")
      return res.json({ id: req.ticket.id, assigned_to: req.user.id });
    res.status(409).json({ error: "This ticket has already been picked up or resolved." });
  });
  router.post("/:id/messages", async (req, res) => {
    const { body, resolve = false } = req.body || {};
    const agent = req.user.role === "agent";
    if (resolve && !agent)
      return res
        .status(403)
        .json({ error: "Only agents can resolve tickets." });
    if (!text(body, 3000) || typeof resolve !== "boolean")
      return res
        .status(422)
        .json({ error: "Enter a reply of up to 3,000 characters." });
    if (agent && req.ticket.assigned_to !== req.user.id)
      return res.status(403).json({ error: "Only the assigned agent can reply or resolve this ticket." });
    const { rows } = await db.query(
      `WITH changed AS (
      UPDATE store_tickets SET updated_at=now(),status=CASE WHEN $2 THEN 'Resolved' WHEN $3 THEN 'In progress' ELSE status END
      WHERE id=$1 AND status<>'Resolved' AND (NOT $3 OR assigned_to=$4) RETURNING id)
      INSERT INTO store_messages(ticket_id,sender_id,author,body) SELECT id,$4,$5,$6 FROM changed RETURNING id`,
      [
        req.ticket.id,
        resolve,
        agent,
        req.user.id,
        agent ? "Support agent" : "Customer",
        body.trim(),
      ],
    );
    if (!rows.length)
      return res
        .status(409)
        .json({ error: "This ticket is already resolved." });
    res.status(201).json(rows[0]);
  });
  return router;
}
