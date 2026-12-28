import fs from "node:fs/promises";
import path from "node:path";

export function fileStore(filePath, seed = []) {
  let queue = Promise.resolve();

  async function ensureFile() {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    try {
      await fs.access(filePath);
    } catch {
      await fs.writeFile(filePath, JSON.stringify(seed, null, 2), "utf8");
    }
  }

  async function load() {
    await ensureFile();
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  }

  function change(mutator) {
    queue = queue.then(async () => {
      const current = await load();
      const nextState = await mutator(current);
      const target = nextState ?? current;
      await fs.writeFile(filePath, JSON.stringify(target, null, 2), "utf8");
      return target;
    });
    return queue;
  }

  return { load, change };
}