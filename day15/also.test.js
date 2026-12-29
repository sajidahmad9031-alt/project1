import test from "node:test";
import assert from "node:assert/strict";
import { alsoBought } from "./also.js";

// 1 = laptop, 2 = laptop bag, 3 = mouse, 9 = carrier bag (almost everybody takes one)
const orders = [
  [1, 2, 9],
  [1, 2, 3, 9],
  [1, 3, 9],
  [4, 9],
  [5, 9],
  [6, 9],
  [1, 2, 2],
  [7, 9],
];

test("the laptop bag is the best tip for a laptop", () => {
  assert.equal(alsoBought(orders, 1)[0].id, 2);
});

test("the carrier bag is NOT a good tip, although it is in 3 of 4 laptop orders", () => {
  const tips = alsoBought(orders, 1);
  assert.deepEqual(
    tips.map((t) => t.id),
    [2, 3, 9]
  );
  assert.deepEqual(
    tips.map((t) => t.both),
    [3, 2, 3]
  );
});

test("the score: both / root(laptop orders x other orders)", () => {
  assert.deepEqual(
    alsoBought(orders, 1).map((t) => t.score),
    [0.87, 0.71, 0.57]
  );
});

test("nobody has bought it yet: no tips", () => {
  assert.deepEqual(alsoBought(orders, 99), []);
  assert.deepEqual(alsoBought([], 1), []);
});

test("respects limit and breaks score ties by smaller product id", () => {
  const tiedOrders = [
    [1, 10],
    [1, 4],
  ];
  const tips = alsoBought(tiedOrders, 1, 2);
  assert.deepEqual(
    tips.map((t) => t.id),
    [4, 10]
  );
});