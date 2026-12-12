import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/api.js";

test("customer ownership, real sessions and a queue shared by two staff accounts", async (t) => {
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
  const call = (path, cookie = "", data) =>
    fetch("http://127.0.0.1:" + server.address().port + "/api" + path, {
      method: data ? "POST" : "GET",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  const password = "only-for-this-local-test";
  async function signup(username) {
    const response = await call("/signup", "", {
      username,
      password,
      role: "agent",
    });
    assert.equal((await response.json()).role, "customer");
    return response.headers.get("set-cookie").split(";")[0];
  }
  const alice = await signup("alice"),
    bob = await signup("bob");
  const agent1 = await signup("support1"),
    agent2 = await signup("support2");
  await db.query(
    "UPDATE store_accounts SET role='agent' WHERE username IN ('support1','support2')",
  );
  assert.equal((await call("/tickets")).status, 401);
  assert.equal(
    (await call("/login", "", { username: "alice", password: "incorrect" }))
      .status,
    401,
  );
  assert.equal((await call("/tickets", alice, { subject: " " })).status, 422);
  const ticket = {
    subject: "Notebook arrived bent",
    category: "Damaged stationery",
    order_number: "PS-1042",
    description: "The hardcover is bent.",
  };
  const { id } = await (await call("/tickets", alice, ticket)).json();
  await call("/tickets", bob, { ...ticket, subject: "Missing pen" });
  assert.equal((await (await call("/tickets", alice)).json()).length, 1);
  assert.equal((await call("/tickets/" + id, bob)).status, 404);
  for (const staff of [agent1, agent2])
    assert.equal((await (await call("/tickets", staff)).json()).length, 2);
  const path = "/tickets/" + id + "/messages";
  assert.equal(
    (
      await call(path, alice, {
        body: "Close",
        author: "Support agent",
        resolve: true,
      })
    ).status,
    403,
  );
  assert.equal((await call(path, bob, { body: "Other customer" })).status, 404);
  assert.equal(
    (await call(path, agent1, { body: "We can replace it." })).status,
    201,
  );
  assert.equal(
    (await call(path, agent2, { body: "Replacement sent.", resolve: true }))
      .status,
    201,
  );
  const detail = await (await call("/tickets/" + id, alice)).json();
  assert.equal(detail.status, "Resolved");
  assert.deepEqual(
    detail.messages.map((m) => m.username),
    ["support1", "support2"],
  );
  await call("/logout", alice, {});
  assert.equal((await call("/tickets", alice)).status, 401);
  const login = await call("/login", "", { username: "alice", password });
  const newCookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await call("/tickets", newCookie)).json())[0].id, id);
});
