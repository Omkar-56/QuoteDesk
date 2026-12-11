import { ticketRoutes } from "./tickets.js";
import express from "express";
import { createHash, randomUUID } from "node:crypto";

export function createApp(
  db,
  { secureCookies = process.env.NODE_ENV === "production" } = {},
) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  // Both demo screens share a workspace. Only the browser holds its secret.
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const token = req.headers.cookie?.match(
      /(?:^|; *)qd_session=([a-f0-9-]{36})(?:;|$)/,
    )?.[1];
    if (!token && req.method !== "GET") {
      return res.status(401).json({ error: "Open the workspace first." });
    }
    const session = token || randomUUID();
    req.workspace = createHash("sha256").update(session).digest("hex");

    if (!token)
      res.cookie("qd_session", session, {
        httpOnly: true,
        sameSite: "lax",
        secure: secureCookies,
        maxAge: 30 * 86400000,
      });
    next();
  });

  app.use("/api/tickets", ticketRoutes(db));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    if (status === 500) console.error(err.message);
    res
      .status(status)
      .json({
        error:
          status === 500
            ? "Could not complete the request."
            : "Invalid request body.",
      });
  });
  return app;
}
