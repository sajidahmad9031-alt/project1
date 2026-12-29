// test/products.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { startShop, TEST_API_KEY } from "./helper.js";

test("GET list: filter, sort and pages", async (t) => {
  const ask = await startShop(t);
  const res = await ask("GET", "/api/products?sort=price_desc&limit=2&page=1");

  assert.equal(res.status, 200);
  assert.deepEqual(
    res.body.items.map((p) => p.id),
    [3, 2]
  );
  assert.equal(res.body.totalPages, 2);
});

test("GET one: 200 or 404", async (t) => {
  const ask = await startShop(t);
  assert.equal((await ask("GET", "/api/products/3")).body.name, "Laptop bag");
  assert.equal((await ask("GET", "/api/products/99")).status, 404);
});

test("POST: 201, and the product can be found afterwards", async (t) => {
  const ask = await startShop(t);
  const payload = { name: "Notebook", category: "office", price: 180, stock: 10 };

  const created = await ask("POST", "/api/products", { body: payload, key: TEST_API_KEY });
  assert.equal(created.status, 201);

  const location = created.headers.get("location");
  assert.ok(location);

  const fetched = await ask("GET", location);
  assert.equal(fetched.status, 200);
  assert.deepEqual(fetched.body, created.body);
  assert.equal(fetched.body.name, "Notebook");
});

test("POST without a key or with a wrong key: 401, and nothing is saved", async (t) => {
  const ask = await startShop(t);
  const payload = { name: "Pen", category: "office", price: 30, stock: 5 };

  const noKey = await ask("POST", "/api/products", { body: payload });
  const badKey = await ask("POST", "/api/products", { body: payload, key: "wrong" });
  const list = await ask("GET", "/api/products");

  assert.equal(noKey.status, 401);
  assert.equal(badKey.status, 401);
  assert.equal(list.body.total, 3);
});

test("POST with wrong data: 400 with every problem", async (t) => {
  const ask = await startShop(t);
  const res = await ask("POST", "/api/products", {
    body: { name: "", price: -5, stock: -1 },
    key: TEST_API_KEY,
  });

  assert.equal(res.status, 400);
  assert.ok(Array.isArray(res.body.details));
  assert.ok(res.body.details.length >= 2);
});

test("PATCH changes only one field, and DELETE works only once", async (t) => {
  const ask = await startShop(t);
  const before = (await ask("GET", "/api/products/1")).body;

  const patched = await ask("PATCH", "/api/products/1", {
    body: { price: 25 },
    key: TEST_API_KEY,
  });
  assert.equal(patched.status, 200);
  assert.deepEqual(patched.body, { ...before, price: 25 });

  const delOnce = await ask("DELETE", "/api/products/1", { key: TEST_API_KEY });
  const delTwice = await ask("DELETE", "/api/products/1", { key: TEST_API_KEY });

  assert.equal(delOnce.status, 204);
  assert.equal(delTwice.status, 404);
});