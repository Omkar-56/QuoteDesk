import express from "express";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import { mkdir, readFile } from "node:fs/promises";
import { api } from "./api.js";
const pooled = Boolean(process.env.DATABASE_URL);
if (!pooled) await mkdir(process.env.DATA_DIR || ".data", { recursive: true });
const client = pooled
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL })
  : new PGlite(process.env.DATA_DIR || ".data");
for (const sql of (
  await readFile(
    new URL("../drizzle/0000_requests.sql", import.meta.url),
    "utf8",
  )
).split("--> statement-breakpoint"))
  await client.query(sql);
function pgSql(sql) {
  let i = 0;
  return sql.replaceAll("?", () => "$" + ++i);
}
const db = {
  query: async (sql, args) => (await client.query(pgSql(sql), args)).rows,
  batch: async (statements) => {
    async function run(tx) {
      for (const [sql, args] of statements) await tx.query(pgSql(sql), args);
    }
    if (!pooled) return client.transaction(run);
    const tx = await client.connect();
    try {
      await tx.query("BEGIN");
      await run(tx);
      await tx.query("COMMIT");
    } catch (e) {
      await tx.query("ROLLBACK");
      throw e;
    } finally {
      tx.release();
    }
  },
};
const app = express();
app.use(
  "/api",
  express.text({ type: "application/json", limit: "16kb" }),
  async (req, res) => {
    const request = new Request(
      req.protocol + "://" + req.get("host") + req.originalUrl,
      {
        method: req.method,
        headers: req.headers,
        body: ["GET", "HEAD"].includes(req.method) ? undefined : req.body,
      },
    );
    const result = await api(request, db);
    res
      .status(result.status)
      .set(Object.fromEntries(result.headers))
      .send(await result.text());
  },
);
app.use(express.static("dist/client"));
app.get("/{*path}", (req, res) =>
  res.sendFile("dist/client/index.html", { root: process.cwd() }),
);
const server = app.listen(
  Number(process.env.PORT || 4173),
  "127.0.0.1" === process.env.HOST ? "127.0.0.1" : "0.0.0.0",
  (err) => {
    if (err) throw err;
    console.log("QuoteDesk listening on " + server.address().port);
  },
);
