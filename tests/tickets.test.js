import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/api.js";
import { triage } from "../server/triage.js";

test("triage distinguishes urgency and abstains on weak matches", () => {
  for (const [subject, expected] of [
    ["My card was charged twice for a single notebook", "High"],
    ["Duplicate charge", "High"],
    ["This sketchbook has a bent cover", "Normal"],
    ["Can I use a fountain pen on this paper?", "Low"],
    ["Please help with order 456", "Review"],
  ]) {
    assert.equal(triage({ subject, description: "" }).priority, expected, subject);
  }
});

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
  const staffList = await (await call("/tickets", agent1)).json();
  const staffDetail = await (await call("/tickets/" + id, agent2)).json();
  assert.equal(staffDetail.triage.topic, "Damaged item");
  assert.deepEqual(staffList[0].triage, staffDetail.triage);
  assert.equal((await (await call("/tickets", alice)).json())[0].triage, undefined);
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
  const claim = "/tickets/" + id + "/claim";
  assert.equal((await call(claim, alice, {})).status, 403);
  assert.equal((await call(path, agent1, { body: "Before pickup" })).status, 403);
  const agents = [agent1, agent2];
  const attempts = await Promise.all(agents.map(cookie => call(claim, cookie, {})));
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 409]);
  const index = attempts.findIndex(r => r.ok);
  const owner = agents[index], other = agents[1-index];
  const name = "support" + (index + 1);
  assert.equal((await call(claim, owner, {})).status, 200);
  assert.equal((await call(path, other, { body: "Duplicate" })).status, 403);
  assert.equal((await call(path, other, { body: "Close", resolve: true })).status, 403);
  assert.equal((await call(path, owner, { body: "We can replace it." })).status, 201);
  assert.equal((await call(path, alice, { body: "Thank you." })).status, 201);
  assert.equal(
    (await call(path, owner, { body: "Replacement sent.", resolve: true }))
      .status,
    201,
  );
  const detail = await (await call("/tickets/" + id, alice)).json();
  assert.equal(detail.status, "Resolved");
  assert.equal(detail.triage, undefined);
  assert.equal(detail.assignee, name);
  assert.equal((await call(claim, other, {})).status, 409);
  assert.deepEqual(
    detail.messages.map((m) => m.username),
    [name, "alice", name],
  );
  await call("/logout", alice, {});
  assert.equal((await call("/tickets", alice)).status, 401);
  const login = await call("/login", "", { username: "alice", password });
  const newCookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await call("/tickets", newCookie)).json())[0].id, id);
});
