// store.js
import fs from "node:fs/promises";
import path from "node:path";

const DATA_FILE = path.resolve("products.json");
const SEED_FILE = path.resolve("products.seed.json");

let queue = Promise.resolve();

export async function load() {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") {
      const seedRaw = await fs.readFile(SEED_FILE, "utf8");
      return JSON.parse(seedRaw);
    }
    throw err;
  }
}

async function save(products) {
  const tmpFile = path.resolve(
    `products.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
  );
  await fs.writeFile(tmpFile, JSON.stringify(products, null, 2) + "\n", "utf8");
  await fs.rename(tmpFile, DATA_FILE);
}

export function change(job) {
  const run = queue.then(async () => {
    const current = await load();
    const { products, result } = await job(current);
    await save(products);
    return result;
  });

  // Keep the queue alive even if a job rejects
  queue = run.catch(() => {});
  return run;
}