import test from "node:test";
import assert from "node:assert/strict";
import { addToCart, debounce, removeOne, totals } from "../public/cart.js";

const tea = { id: 1, name: "Tea", price: 20, stock: 2 };
const cup = { id: 2, name: "Cup", price: 150, stock: 9 };

test("the same product twice is one line with qty 2", () => {
  const cart = addToCart(addToCart([], tea), tea);
  assert.deepEqual(cart, [{ id: 1, name: "Tea", price: 20, qty: 2 }]);
});

test("never more than the stock", () => {
  const cart = [tea, tea, tea, tea].reduce(addToCart, []);
  assert.equal(cart[0].qty, 2);
});

test("removeOne: at 0 the line disappears", () => {
  const cart = [tea, tea, cup].reduce(addToCart, []);
  assert.deepEqual(totals(cart), { items: 3, price: 190 });
  assert.equal(removeOne(cart, 1)[0].qty, 1);
  assert.deepEqual(removeOne(cart, 2).map((l) => l.id), [1]);
  assert.deepEqual(totals([]), { items: 0, price: 0 });
});

test("debounce: many calls, only the last one counts", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const calls = [];
  const search = debounce((text) => calls.push(text), 300);

  for (const text of ["l", "la", "lap"]) {
    search(text);
    t.mock.timers.tick(100);
  }

  assert.deepEqual(calls, []);
  t.mock.timers.tick(200);
  assert.deepEqual(calls, ["lap"]);
});