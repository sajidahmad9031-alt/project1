// test/errors.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { startShop, TEST_API_KEY } from "./helper.js";

test("broken JSON: 400 as JSON, without file paths", async (t) => {
  const ask = await startShop(t);
  const res = await ask("POST", "/api/products", { body: "{bad json", key: TEST_API_KEY });

  assert.equal(res.status, 400);
  assert.match(res.headers.get("content-type") ?? "", /application\/json/);
  assert.doesNotMatch(JSON.stringify(res.body), /[A-Za-z]:\\|\/src\//);
});

test("unknown route: 404 as JSON", async (t) => {
  const ask = await startShop(t);
  const res = await ask("GET", "/api/does-not-exist");

  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type") ?? "", /application\/json/);
});

test("a bug in the store: 500, and the client sees no details", async (t) => {
  const brokenStore = {
    load: async () => {
      throw new Error("password of the database: 1234");
    },
    change: async () => {
      throw new Error("password of the database: 1234");
    },
  };

  const ask = await startShop(t, { store: brokenStore });
  const res = await ask("GET", "/api/products");

  assert.equal(res.status, 500);
  assert.doesNotMatch(JSON.stringify(res.body), /password|1234/i);
});