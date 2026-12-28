import path from "node:path";
import { createApp } from "./app.js";
import { fileStore } from "./store.js";

const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("Startup failed: API_KEY is missing in environment");
  process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);
const dataFile = path.resolve("data/products.json");
const store = fileStore(dataFile, []);

const app = createApp({ store, apiKey });

app.listen(port, () => {
  console.log(`Shop: http://localhost:${port}`);
});