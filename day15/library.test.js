import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createLibrary } from "./library.js";

async function request(app, method, path, body) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    return { status: res.status, headers: res.headers, json };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("1. sorting once does not change the normal list", async () => {
  const app = createLibrary();
  const sorted = await request(app, "GET", "/books?sort=pages");
  const normal = await request(app, "GET", "/books");

  assert.equal(sorted.status, 200);
  assert.ok(sorted.json[0].pages >= sorted.json[1].pages);
  assert.equal(normal.json[0].id, 1);
});

test("2. the free books", async () => {
  const app = createLibrary();
  const res = await request(app, "GET", "/books/free");
  assert.equal(res.status, 200);
  assert.ok(res.json.every((b) => b.lentTo === null));
});

test("3. a new book: 201", async () => {
  const app = createLibrary();
  const res = await request(app, "POST", "/books", { title: "SICP", pages: 657 });
  assert.equal(res.status, 201);
  assert.equal(res.json.title, "SICP");
});

test("4. a book with -5 pages is refused", async () => {
  const app = createLibrary();
  const res = await request(app, "POST", "/books", { title: "Bad", pages: -5 });
  assert.equal(res.status, 400);
});

test("5. ids are never used twice", async () => {
  const app = createLibrary();
  await request(app, "DELETE", "/books/2");
  const created = await request(app, "POST", "/books", { title: "New", pages: 120 });
  assert.notEqual(created.json.id, 2);
  assert.ok(created.json.id > 2);
});

test("6. lend a book for 14 days", async () => {
  const app = createLibrary({ today: () => new Date("2026-12-01T00:00:00Z") });
  const res = await request(app, "POST", "/books/1/lend", { name: "Asha" });
  assert.equal(res.status, 200);
  assert.equal(res.json.lentTo, "Asha");
  assert.equal(res.json.due, "2026-12-15");
});

test("7. nobody gets a book that somebody else has", async () => {
  const app = createLibrary();
  const first = await request(app, "POST", "/books/1/lend", { name: "Asha" });
  const second = await request(app, "POST", "/books/1/lend", { name: "Ravi" });
  assert.equal(first.status, 200);
  assert.equal(second.status, 409);
});

test("8. deleting a book that doesn't exist deletes nothing", async () => {
  const app = createLibrary();
  const before = await request(app, "GET", "/books");
  await request(app, "DELETE", "/books/999");
  const after = await request(app, "GET", "/books");
  assert.equal(after.json.length, before.json.length);
});

test("9. errors are JSON, and unknown books are 404", async () => {
  const app = createLibrary();
  const res = await request(app, "GET", "/books/999");
  assert.equal(res.status, 404);
  assert.equal(typeof res.json.error, "string");
});