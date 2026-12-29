// test/orders.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { startShop } from "./helper.js";

test("an order lowers the stock", async (t) => {
  const ask = await startShop(t);
  const res = await ask("POST", "/api/orders", {
    body: { items: [{ id: 1, qty: 2 }] },
  });

  assert.equal(res.status, 201);
  const product = (await ask("GET", "/api/products/1")).body;
  assert.equal(product.stock, 3);
});

test("all or nothing", async (t) => {
  const ask = await startShop(t);
  const res = await ask("POST", "/api/orders", {
    body: { items: [{ id: 1, qty: 1 }, { id: 2, qty: 999 }] },
  });

  assert.equal(res.status, 409);
  const p1 = (await ask("GET", "/api/products/1")).body;
  assert.equal(p1.stock, 5);
});

test("the rush: 12 customers, 5 pairs of shoes", async (t) => {
  const shoes = [{ id: 10, name: "Running shoes", category: "shoes", price: 2500, stock: 5 }];
  const ask = await startShop(t, { products: shoes });

  const results = await Promise.all(
    Array.from({ length: 12 }, () =>
      ask("POST", "/api/orders", { body: { items: [{ id: 10, qty: 1 }] } })
    )
  );

  const ok = results.filter((r) => r.status === 201).length;
  const conflicts = results.filter((r) => r.status === 409).length;
  const finalShoe = (await ask("GET", "/api/products/10")).body;

  assert.equal(ok, 5);
  assert.equal(conflicts, 7);
  assert.equal(finalShoe.stock, 0);
});