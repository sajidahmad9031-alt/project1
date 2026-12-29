// test/helper.js
import { createApp } from "../src/app.js";
import { memoryStore } from "../src/store.js";

export const TEST_API_KEY = "test-secret-key";

export const sampleProducts = [
  { id: 1, name: "Tea", category: "drink", price: 20, stock: 5 },
  { id: 2, name: "Cup", category: "kitchen", price: 150, stock: 9 },
  { id: 3, name: "Laptop bag", category: "bags", price: 1200, stock: 4 },
];

export async function startShop(t, { products = sampleProducts, apiKey = TEST_API_KEY, store } = {}) {
  const activeStore = store ?? memoryStore(products);
  const app = createApp({ store: activeStore, apiKey });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  t.after(() => {
    server.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return async function ask(method, path, { body, key } = {}) {
    const headers = {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(key && { "X-Api-Key": key }),
    };

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });

    const rawText = await res.text();
    let parsedBody = null;
    if (rawText.length > 0) {
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        parsedBody = rawText;
      }
    }

    return {
      status: res.status,
      headers: res.headers,
      body: parsedBody,
    };
  };
}