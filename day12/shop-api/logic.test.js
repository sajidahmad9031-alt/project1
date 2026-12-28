import test from "node:test";
import assert from "node:assert/strict";
import { search, checkProduct, placeOrder } from "./logic.js";

const products = [
  { id: 1, name: "Cotton T-shirt", category: "clothes", price: 399, stock: 40 },
  { id: 2, name: "Running shoes", category: "shoes", price: 2499, stock: 2 },
  { id: 3, name: "Laptop bag", category: "bags", price: 1299, stock: 8 },
  { id: 4, name: "Denim shirt", category: "clothes", price: 899, stock: 25 },
];

const ids = (query) => search(products, query).items.map((p) => p.id);

// ---------- search ----------
test("filters can be combined, and q ignores capital letters", () => {
  assert.deepEqual(ids({ category: "clothes" }), [1, 4]);
  assert.deepEqual(ids({ q: "SHIRT", min: "500" }), [4]);
  assert.deepEqual(ids({ max: "1299" }), [1, 3, 4]);
});

test("sort up and down", () => {
  assert.deepEqual(ids({ sort: "price" }), [1, 4, 3, 2]);
  assert.deepEqual(ids({ sort: "-price" }), [2, 3, 4, 1]);
  assert.deepEqual(ids({ sort: "name" }), [1, 4, 3, 2]);
  assert.throws(() => ids({ sort: "password" }), /Sort by one of/);
});

test("pages", () => {
  const second = search(products, { limit: "3", page: "2" });
  assert.deepEqual([second.total, second.page, second.pages, second.items.length], [4, 2, 2, 1]);
  assert.deepEqual(ids({ page: "9" }), []);
  assert.throws(() => ids({ page: "0" }), /page must be/);
  assert.equal(search([], {}).pages, 1);
});

// ---------- checkProduct ----------
test("a good product has no errors, and a bad one shows ALL errors", () => {
  assert.deepEqual(checkProduct({ name: "Pen", category: "office", price: 20, stock: 5 }), []);
  assert.equal(checkProduct({ name: "P", price: "20", stock: -1 }).length, 4);
  const extra = { name: "Pen", category: "office", price: 20, stock: 5, id: 99 };
  assert.match(checkProduct(extra)[0], /unknown field: id/);
  assert.equal(checkProduct(null).length, 1);
});

test("PATCH checks only what was sent", () => {
  assert.deepEqual(checkProduct({ price: 25 }, { partial: true }), []);
  assert.equal(checkProduct({ price: -1 }, { partial: true }).length, 1);
  assert.equal(checkProduct({}, { partial: true }).length, 1);
});

// ---------- placeOrder ----------
test("an order adds up the total and lowers the stock", () => {
  const order = placeOrder(products, [
    { id: 1, qty: 2 },
    { id: 3, qty: 1 },
  ]);
  assert.equal(order.total, 2097);
  assert.deepEqual(
    order.products.map((p) => p.stock),
    [38, 2, 7, 25]
  );
  assert.equal(products[0].stock, 40);
});

test("all or nothing: one missing item stops the whole order", () => {
  const tooMany = [
    { id: 1, qty: 1 },
    { id: 2, qty: 3 },
  ];
  assert.throws(() => placeOrder(products, tooMany), /Only 2 of Running shoes left/);
  assert.throws(() => placeOrder(products, [{ id: 99, qty: 1 }]), /No product with id 99/);
  assert.throws(() => placeOrder(products, undefined));
  assert.throws(() => placeOrder(products, []));
  for (const qty of [0, 1.5, -5, "2"]) {
    assert.throws(() => placeOrder(products, [{ id: 1, qty }]));
  }
});

test("the trick: 2 shoes and 1 more shoe are 3 shoes", () => {
  assert.throws(
    () =>
      placeOrder(products, [
        { id: 2, qty: 2 },
        { id: 2, qty: 1 },
      ]),
    /Only 2/
  );
});