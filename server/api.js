import express from "express";
import { accountRoutes } from "./auth.js";
import { ticketRoutes } from "./tickets.js";

export function createApp(
  db,
  { secureCookies = process.env.NODE_ENV === "production" } = {},
) {
  const app = express();
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method === "POST" && !req.is("application/json"))
      return res.status(415).json({ error: "Send JSON." });
    next();
  });
  app.use(express.json({ limit: "16kb" }));
  app.use("/api", accountRoutes(db, secureCookies));
  app.use(
    "/api/tickets",
    (req, res, next) =>
      req.user ? next() : res.status(401).json({ error: "Please sign in." }),
    ticketRoutes(db),
  );
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (!err.status) console.error(err.message);
    res
      .status(err.status || 500)
      .json({
        error: err.status
          ? "Invalid request body."
          : "Could not complete the request.",
      });
  });
  return app;
}
