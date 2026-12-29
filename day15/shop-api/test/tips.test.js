import test from "node:test";
import assert from "node:assert/strict";
import { getProductTips } from "../src/tips.js";

const products = [
  { id: 1, name: "Laptop", price: 999 },
  { id: 2, name: "Laptop Bag", price: 49 },
  { id: 3, name: "Mouse", price: 29 },
  { id: 9, name: "Carrier Bag", price: 2 },
];

test("returns up to 3 matching product objects for a bought item", () => {
  const orders = [
    { id: "o1", items: [1, 2, 9] },
    { id: "o2", items: [1, 2, 3, 9] },
    { id: "o3", items: [1, 3, 9] },
    { id: "o4", items: [9] },
  ];

  const tips = getProductTips(products, orders, 1, 3);
  assert.equal(tips.length, 3);
  assert.equal(tips[0].id, 2);
  assert.ok(tips.every((item) => typeof item.name === "string"));
});

test("returns an empty array for a product nobody has bought yet", () => {
  const orders = [{ id: "o1", items: [1, 2] }];
  assert.deepEqual(getProductTips(products, orders, 999, 3), []);
});

test("supports both raw ID arrays and order objects with item records", () => {
  const orders = [
    [1, 2],
    { id: "o2", items: [{ productId: 1 }, { productId: 3 }] },
  ];

  const tips = getProductTips(products, orders, 1, 3);
  assert.deepEqual(
    tips.map((item) => item.id),
    [2, 3]
  );
});