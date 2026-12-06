import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { api } from "../server/api.js";

test("submission validation and quote ownership survive direct API calls", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(
      await readFile(
        new URL("../drizzle/0000_requests.sql", import.meta.url),
        "utf8",
      ),
    );
    function sql(query) {
      let index = 0;
      return query.replaceAll("?", () => "$" + ++index);
    }
    const db = {
      query: async (q, a) => (await pg.query(sql(q), a)).rows,
      batch: (items) =>
        pg.transaction(async (tx) => {
          for (const [q, a] of items) await tx.query(sql(q), a);
        }),
    };
    const call = (cookie = "", path = "", method = "GET", data) =>
      api(
        new Request("https://demo.test/api/requests" + path, {
          method,
          headers: { cookie },
          body: data === undefined ? undefined : JSON.stringify(data),
        }),
        db,
      );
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
