import express from "express";
import helmet from "helmet";
import { createLimiter } from "../../limiter.js";
import { createRateLimitMiddleware } from "./rate-limit.js";
import { getProductTips } from "./tips.js";

export function createApp({ store, limiter, HttpError } = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());

  const allow = limiter ?? createLimiter({ max: 300, windowMs: 60_000 });
  app.use(createRateLimitMiddleware(allow, HttpError));

  app.use(express.json());

  app.get("/api/products", async (req, res, next) => {
    try {
      const state = await store.readState();
      res.json(state.products);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/products/:id/tips", async (req, res, next) => {
    try {
      const productId = Number(req.params.id);
      const { products, orders } = await store.readState();
      res.json(getProductTips(products, orders, productId, 3));
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/orders", async (req, res, next) => {
    try {
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      if (items.length === 0) {
        return res.status(400).json({ error: "items are required" });
      }

      const order = await store.change((state) => {
        const byId = new Map(state.products.map((p) => [Number(p.id), p]));
        for (const rawItem of items) {
          const id = Number(rawItem?.productId ?? rawItem?.id ?? rawItem);
          const qty = Number(rawItem?.qty ?? 1);
          const product = byId.get(id);
          if (!product || !Number.isFinite(qty) || qty <= 0) {
            throw Object.assign(new Error("Invalid product in order"), { status: 400 });
          }
          if (typeof product.stock === "number" && product.stock < qty) {
            throw Object.assign(new Error("Insufficient stock"), { status: 409 });
          }
          if (typeof product.stock === "number") {
            product.stock -= qty;
          }
        }

        const created = {
          id: `ord-${state.orders.length + 1}`,
          items,
          createdAt: new Date().toISOString(),
        };
        state.orders.push(created);
        return created;
      });

      return res.status(201).json(order);
    } catch (err) {
      return next(err);
    }
  });

  app.use((err, req, res, next) => {
    const status = err?.status ?? 500;
    res.status(status).json({ error: err?.message ?? "Something went wrong" });
  });

  return app;
}