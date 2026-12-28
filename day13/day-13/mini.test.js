import test from "node:test";
import assert from "node:assert/strict";
import { miniExpress } from "./mini.js";

async function ask(app, method, path) {
  const answer = {};
  const res = { send: (status, body) => Object.assign(answer, { status, body }) };
  await app.handle({ method, path }, res);
  return answer;
}

test("finds the route by method AND path", async () => {
  const app = miniExpress();
  app.get("/tea", (req, res) => res.send(200, "Here is your tea"));
  app.post("/tea", (req, res) => res.send(201, "New tea"));

  assert.deepEqual(await ask(app, "GET", "/tea"), { status: 200, body: "Here is your tea" });
  assert.deepEqual(await ask(app, "POST", "/tea"), { status: 201, body: "New tea" });
  assert.equal((await ask(app, "GET", "/coffee")).status, 404);
});

test("middleware runs in order, and next() goes on", async () => {
  const steps = [];
  const app = miniExpress();
  app.use((req, res, next) => {
    steps.push("first");
    return next();
  });
  app.use(async (req, res, next) => {
    steps.push("before");
    await next();
    steps.push("after");
  });
  app.get("/", (req, res) => {
    steps.push("route");
    res.send(200, "ok");
  });

  await ask(app, "GET", "/");
  assert.deepEqual(steps, ["first", "before", "route", "after"]);
});

test("without next(), the request stops here", async () => {
  const app = miniExpress();
  app.use((req, res) => res.send(401, "No key"));
  app.get("/", () => assert.fail("the route must not run"));

  assert.equal((await ask(app, "GET", "/")).status, 401);
});

test("an error jumps over normal layers to the error handler (4 parameters)", async () => {
  const app = miniExpress();
  app.get("/", async () => {
    throw new Error("boom");
  });
  app.use(() => assert.fail("a normal layer must be skipped"));
  app.use((err, req, res, next) => res.send(500, err.message));

  assert.deepEqual(await ask(app, "GET", "/"), { status: 500, body: "boom" });
});
