import path from "node:path";
import { createStateStore } from "../src/store.js";

const stateFile = path.resolve("data/state.json");
const store = createStateStore(stateFile, { products: [], orders: [] });

const bundles = [
  [1, 2, 9],
  [1, 2, 3, 9],
  [1, 3, 9],
  [2, 3],
  [4, 9],
  [5, 9],
  [6, 9],
  [7, 9],
];

await store.change((state) => {
  const productIds = state.products.map((p) => p.id);
  const generated = [];

  for (let i = 0; i < 200; i += 1) {
    const base = bundles[i % bundles.length].filter((id) =>
      productIds.length ? productIds.includes(id) : true
    );
    const items = base.length ? [...base] : productIds.slice(0, 2);
    if (productIds.length > 0 && i % 5 === 0) {
      const extra = productIds[i % productIds.length];
      if (!items.includes(extra)) items.push(extra);
    }
    generated.push({
      id: `seed-${i + 1}`,
      items,
      createdAt: new Date(Date.now() - i * 60_000).toISOString(),
    });
  }

  state.orders = generated;
});

console.log("Seeded 200 orders into data/state.json");