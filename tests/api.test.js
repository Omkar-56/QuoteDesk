import { once } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { createApp } from "../server/api.js";

test("submission validation and quote ownership survive direct API calls", async (t) => {
  const pg = new PGlite();
  try {
    await pg.exec(
      await readFile(
        new URL("../server/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    const server = createApp(pg).listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => new Promise(resolve => server.close(resolve)));
    const url = "http://127.0.0.1:" + server.address().port + "/api/requests";
    const call = (cookie = "", path = "", method = "GET", data) =>
      fetch(url + path, { method, headers: {cookie, "Content-Type": "application/json"},
        body: JSON.stringify(data) });
    const session = async () =>
      (await call()).headers.get("set-cookie").split(";")[0];
    const alice = await session(),
      bob = await session();
    const r = {
      company: "Workflow test",
      email: "sample@example.com",
      quantity: 500,
      length: 240,
      width: 160,
      height: 80,
      style: "Mailer box",
      deadline: "2099-08-18",
      notes: "",
    };
    for (const invalid of [
      { quantity: 0 },
      { length: -4 },
      { deadline: "2099-02-31" },
      { email: "invalid" },
    ])
      assert.equal(
        (await call(alice, "", "POST", { ...r, ...invalid })).status,
        422,
      );
    const created = await call(alice, "", "POST", r);
    assert.equal(created.status, 201);
    const { id } = await created.json(),
      path = "/" + id + "/quote";
    const quote = { cents: 97500, followup: "2099-08-10", status: "Quoted" };
    assert.equal((await call(alice, path, "PUT", quote)).status, 200);
    assert.equal(
      (
        await call(bob, path, "PUT", {
          ...quote,
          cents: 3,
          status: "Lost",
          workspace: alice,
        })
      ).status,
      404,
    );
    const saved = (await (await call(alice)).json()).find(
      (row) => row.id === id,
    );
    assert.equal(saved.cents, 97500);
    assert.equal(saved.status, "Quoted");
    assert.ok(!(await (await call(bob)).json()).some((row) => row.id === id));
  } finally {
    await pg.close();
  }
});
