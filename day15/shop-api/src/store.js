import fs from "node:fs/promises";
import path from "node:path";

export function createStateStore(filePath, initialState) {
  let queue = Promise.resolve();

  async function readState() {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(raw);
      return {
        products: Array.isArray(parsed.products)
          ? parsed.products
          : structuredClone(initialState.products),
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
    } catch (err) {
      if (err?.code === "ENOENT") {
        const seeded = structuredClone(initialState);
        await writeStateAtomic(seeded);
        return seeded;
      }
      throw err;
    }
  }

  async function writeStateAtomic(state) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), "utf8");
    await fs.rename(tmpPath, filePath);
  }

  function change(mutator) {
    queue = queue.then(async () => {
      const current = await readState();
      const draft = structuredClone(current);
      const result = await mutator(draft);
      await writeStateAtomic(draft);
      return result;
    });
    return queue;
  }

  return { readState, change };
}