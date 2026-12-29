import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { createApp } from "./app.js";
import { createStateStore } from "./store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 3000);
const stateFile = path.resolve(__dirname, "../data/state.json");

const store = createStateStore(stateFile, { products: [], orders: [] });
const app = createApp({ store });

app.use(express.static(path.resolve(__dirname, "../public")));

app.listen(port, () => {
  console.log(`Shop running at http://localhost:${port}`);
});
