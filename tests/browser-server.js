// Local Playwright fixture. Staff credentials exist only in this disposable database.
import express from "express";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/api.js";

const db = new PGlite();
await db.exec(
  await readFile(new URL("../server/support.sql", import.meta.url), "utf8"),
);
const app = createApp(db, { secureCookies: false });
app.use(express.static("dist/client"));
const server = app.listen(Number(process.env.PORT), "127.0.0.1");
await once(server, "listening");
for (const i of [1, 2]) {
  const username = process.env["AGENT" + i + "_USERNAME"];
  const password = process.env["AGENT" + i + "_PASSWORD"];
  const response = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/signup",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    },
  );
  if (!response.ok) throw Error("Could not provision test staff.");
  await db.query("UPDATE store_accounts SET role='agent' WHERE username=$1", [
    username,
  ]);
}
app.get("/ready", (_, res) => res.send("ready"));
