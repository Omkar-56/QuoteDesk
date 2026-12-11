import express from "express";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import { mkdir, readFile } from "node:fs/promises";
import { createApp } from "./api.js";

let db;
if (process.env.DATABASE_URL) {
  db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
} else {
  if (process.env.NODE_ENV === "production") throw new Error("Set DATABASE_URL before starting in production.");
  const directory = process.env.DATA_DIR || ".data";
  await mkdir(directory, { recursive: true });
  db = new PGlite(directory);
}
const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
// Both database drivers accept a single SQL statement per query.
for (const statement of schema.split(";").filter(sql => sql.trim())) {
  await db.query(statement);
}
const supportSchema = await readFile(new URL("./support.sql", import.meta.url), "utf8");
for (const sql of supportSchema.split(";").filter(sql => sql.trim())) await db.query(sql);
const app = createApp(db);
app.use(express.static("dist/client"));
const port = Number(process.env.PORT || 4173);
app.listen(port, process.env.HOST || "0.0.0.0", err => {
  if (err) throw err;
  console.log("QuoteDesk listening on port " + port);
});

