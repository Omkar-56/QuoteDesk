import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/api.js";

test("only the same workspace can read, reply to and resolve a ticket", async (t) => {
  const db = new PGlite();
  await db.exec(
    await readFile(new URL("../server/support.sql", import.meta.url), "utf8"),
  );
  const server = createApp(db).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((done) => server.close(done));
    await db.close();
  });
  const url = "http://127.0.0.1:" + server.address().port + "/api/tickets";
  const call = (cookie, path = "", data) =>
    fetch(url + path, {
      method: data ? "POST" : "GET",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  const session = async () =>
    (await call("")).headers.get("set-cookie").split(";")[0];
  const customer = await session(),
    other = await session();
  assert.equal((await call(customer, "", { subject: " " })).status, 422);
  const created = await call(customer, "", {
    subject: "Login issue",
    category: "Account",
    description: "Mobile login fails.",
  });
  assert.equal(created.status, 201);
  const path = "/" + (await created.json()).id;
  const reply = {
    author: "Support agent",
    body: "Your account is unlocked.",
    resolve: true,
  };
  assert.equal((await call(other, path)).status, 404);
  assert.equal((await call(other, path + "/messages", reply)).status, 404);
  assert.equal(
    (await call(customer, path + "/messages", { ...reply, author: "Customer" }))
      .status,
    422,
  );
  assert.equal((await call(customer, path + "/messages", reply)).status, 201);
  const ticket = await (await call(customer, path)).json();
  assert.equal(ticket.status, "Resolved");
  assert.deepEqual(
    ticket.messages.map((m) => m.body),
    [reply.body],
  );
  assert.equal((await call(customer, path + "/messages", reply)).status, 404);
});
