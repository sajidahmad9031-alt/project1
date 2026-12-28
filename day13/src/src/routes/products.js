import { Router } from "express";
import { HttpError } from "../errors.js";
import { requireKey, validate } from "../middleware.js";
import {
  changeProductSchema,
  newProductSchema,
  productQuerySchema,
} from "../schemas.js";

export function productRoutes(store, apiKey) {
  const router = Router();
  const guard = requireKey(apiKey);

  router.get("/", validate(productQuerySchema, "query"), async (req, res) => {
    const { page, limit, sort, q } = req.valid.query;
    let items = await store.load();

    if (q) {
      const needle = q.toLowerCase();
      items = items.filter((p) => p.name.toLowerCase().includes(needle));
    }

    const desc = sort.startsWith("-");
    const field = desc ? sort.slice(1) : sort;
    items = [...items].sort((a, b) => {
      if (a[field] < b[field]) return desc ? 1 : -1;
      if (a[field] > b[field]) return desc ? -1 : 1;
      return 0;
    });

    const start = (page - 1) * limit;
    res.json(items.slice(start, start + limit));
  });

  router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const items = await store.load();
    const product = items.find((p) => p.id === id);
    if (!product) {
      throw new HttpError(404, "Product not found");
    }
    res.json(product);
  });

  router.post("/", guard, validate(newProductSchema), async (req, res) => {
    let created;
    await store.change((items) => {
      const nextId = items.reduce((max, p) => Math.max(max, p.id), 0) + 1;
      created = { id: nextId, ...req.valid.body };
      return [...items, created];
    });

    res.status(201).location(`/api/products/${created.id}`).json(created);
  });

  router.patch("/:id", guard, validate(changeProductSchema), async (req, res) => {
    const id = Number(req.params.id);
    let updated;

    await store.change((items) => {
      const index = items.findIndex((p) => p.id === id);
      if (index === -1) {
        throw new HttpError(404, "Product not found");
      }
      updated = { ...items[index], ...req.valid.body };
      const nextItems = [...items];
      nextItems[index] = updated;
      return nextItems;
    });

    res.json(updated);
  });

  router.delete("/:id", guard, async (req, res) => {
    const id = Number(req.params.id);

    await store.change((items) => {
      const exists = items.some((p) => p.id === id);
      if (!exists) {
        throw new HttpError(404, "Product not found");
      }
      return items.filter((p) => p.id !== id);
    });

    res.status(204).end();
  });

  return router;
}