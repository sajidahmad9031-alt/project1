import test from "node:test";
import assert from "node:assert/strict";
import { createLimiter } from "./limiter.js";

function clock() {
  let time = 0;
  return {
    now: () => time,
    forward: (seconds) => {
      time += seconds * 1000;
    },
  };
}

test("3 visits per minute are fine, the 4th is not", () => {
  const { now } = clock();
  const allow = createLimiter({ max: 3, windowMs: 60_000, now });
  assert.deepEqual(allow("asha"), { ok: true, left: 2 });
  allow("asha");
  assert.deepEqual(allow("asha"), { ok: true, left: 0 });
  assert.deepEqual(allow("asha"), { ok: false, retryAfter: 60 });
});

test("every visitor has an own counter", () => {
  const { now } = clock();
  const allow = createLimiter({ max: 1, windowMs: 60_000, now });
  assert.equal(allow("asha").ok, true);
  assert.equal(allow("ravi").ok, true);
  assert.equal(allow("asha").ok, false);
});

test("the window slides: old visits are forgotten one by one", () => {
  const { now, forward } = clock();
  const allow = createLimiter({ max: 2, windowMs: 60_000, now });
  allow("asha");
  forward(40);
  allow("asha");
  forward(10);
  assert.deepEqual(allow("asha"), { ok: false, retryAfter: 10 });
  forward(10);
  assert.equal(allow("asha").ok, true);
  assert.equal(allow("asha").ok, false);
});

test("refused visits do not count", () => {
  const { now, forward } = clock();
  const allow = createLimiter({ max: 1, windowMs: 60_000, now });
  allow("bot");
  for (let i = 0; i < 100; i += 1) allow("bot");
  forward(60);
  assert.equal(allow("bot").ok, true);
});