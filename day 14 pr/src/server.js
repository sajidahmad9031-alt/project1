import fs from "node:fs/promises";
import path from "node:path";
import { createApp } from "./app.js";
import { inLine } from "./store.js";

const DATA_FILE = path.resolve("data/products.json");
const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.API_KEY || "dev-key";

function fileStore(filePath = DATA_FILE) {
  const load = async () => {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? structuredClone(parsed) : [];
    } catch (err) {
      if (err?.code === "ENOENT") return [];
      throw err;
    }
  };

  const save = async (next) => {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(next, null, 2), "utf8");
    await fs.rename(tmpPath, filePath);
  };

  return {
    load,
    change: inLine(load, save),
  };
}

const store = fileStore();
const app = createApp({ store, apiKey: API_KEY });

app.listen(PORT, () => {
  console.log(`Shop running at http://localhost:${PORT}`);
});