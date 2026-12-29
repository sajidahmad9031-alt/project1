import express from "express";

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isSafeImageUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function validateProduct(body) {
  const details = [];
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!name || name.length > 80) {
    details.push({ field: "name", message: "Name must be 1 to 80 characters" });
  }
  if (typeof body?.price !== "number" || !Number.isFinite(body.price) || body.price < 0) {
    details.push({ field: "price", message: "Price must be a non-negative number" });
  }
  if (typeof body?.stock !== "number" || !Number.isInteger(body.stock) || body.stock < 0) {
    details.push({ field: "stock", message: "Stock must be a non-negative integer" });
  }

  const rawImage = body?.image;
  let image = null;
  if (rawImage !== undefined && rawImage !== null && rawImage !== "") {
    if (!isSafeImageUrl(rawImage)) {
      details.push({
        field: "image",
        message: "Image must be a relative path or http(s) URL",
      });
    } else {
      image = rawImage.trim();
    }
  }

  const category =
    typeof body?.category === "string" && body.category.trim()
      ? body.category.trim()
      : "general";

  return {
    details,
    value: {
      name,
      category,
      price: body?.price,
      stock: body?.stock,
      ...(image !== null ? { image } : {}),
    },
  };
}

export function createApp({ store, apiKey = process.env.API_KEY || "dev-key" }) {
  const app = express();

  app.use((req, res, next) => {
    express.json()(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: "Invalid JSON" });
      }
      return next();
    });
  });

  function requireKey(req, res, next) {
    const provided = req.get("X-Api-Key");
    if (!provided || provided !== apiKey) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    return next();
  }

  app.get("/api/products", async (req, res, next) => {
    try {
      const itemsAll = await store.load();
      const q = String(req.query.q ?? "").trim().toLowerCase();
      const category = String(req.query.category ?? "").trim().toLowerCase();
      const sort = String(req.query.sort ?? "");
      const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
      const limit = Math.max(1, Math.min(50, Number.parseInt(String(req.query.limit ?? "12"), 10) || 12));

      let filtered = itemsAll.filter((p) => {
        const matchesQ = !q || String(p.name).toLowerCase().includes(q);
        const matchesCat = !category || String(p.category ?? "").toLowerCase() === category;
        return matchesQ && matchesCat;
      });

      if (sort === "price_asc") {
        filtered = [...filtered].sort((a, b) => a.price - b.price);
      } else if (sort === "price_desc") {
        filtered = [...filtered].sort((a, b) => b.price - a.price);
      }

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      const items = filtered.slice(start, start + limit);

      return res.json({ items, total, page, totalPages });
    } catch (err) {
      return next(err);
    }
  });

  app.get("/api/products/:id", async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return res.status(404).json({ error: "Not found" });

      const items = await store.load();
      const product = items.find((p) => p.id === id);
      if (!product) return res.status(404).json({ error: "Not found" });

      return res.json(product);
    } catch (err) {
      return next(err);
    }
  });

  app.post("/api/products", requireKey, async (req, res, next) => {
    try {
      const { details, value } = validateProduct(req.body);
      if (details.length > 0) {
        return res.status(400).json({ error: "Validation failed", details });
      }

      const created = await store.change(async (items) => {
        const nextId = items.reduce((max, p) => Math.max(max, p.id), 0) + 1;
        const product = { id: nextId, ...value };
        return { state: [...items, product], value: product };
      });

      res.set("Location", `/api/products/${created.id}`);
      return res.status(201).json(created);
    } catch (err) {
      return next(err);
    }
  });

  app.patch("/api/products/:id", requireKey, async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return res.status(404).json({ error: "Not found" });

      if (
        req.body?.image !== undefined &&
        req.body.image !== null &&
        req.body.image !== "" &&
        !isSafeImageUrl(req.body.image)
      ) {
        return res.status(400).json({
          error: "Validation failed",
          details: [{ field: "image", message: "Image must be a relative path or http(s) URL" }],
        });
      }

      const updated = await store.change(async (items) => {
        const idx = items.findIndex((p) => p.id === id);
        if (idx === -1) return { state: items, value: null };

        const current = items[idx];
        const nextProduct = {
          ...current,
          ...(req.body?.name !== undefined ? { name: String(req.body.name).trim() } : {}),
          ...(req.body?.category !== undefined ? { category: String(req.body.category).trim() } : {}),
          ...(req.body?.price !== undefined ? { price: req.body.price } : {}),
          ...(req.body?.stock !== undefined ? { stock: req.body.stock } : {}),
          ...(req.body?.image !== undefined
            ? { image: req.body.image ? String(req.body.image).trim() : null }
            : {}),
        };
        const nextItems = [...items];
        nextItems[idx] = nextProduct;
        return { state: nextItems, value: nextProduct };
      });

      if (!updated) return res.status(404).json({ error: "Not found" });
      return res.json(updated);
    } catch (err) {
      return next(err);
    }
  });

  app.delete("/api/products/:id", requireKey, async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return res.status(404).json({ error: "Not found" });

      const deleted = await store.change(async (items) => {
        const exists = items.some((p) => p.id === id);
        if (!exists) return { state: items, value: false };
        return { state: items.filter((p) => p.id !== id), value: true };
      });

      if (!deleted) return res.status(404).json({ error: "Not found" });
      return res.status(204).end();
    } catch (err) {
      return next(err);
    }
  });

  app.post("/api/orders", async (req, res, next) => {
    try {
      const lines = Array.isArray(req.body?.items) ? req.body.items : [];
      if (lines.length === 0) {
        return res.status(400).json({ error: "Order items are required" });
      }

      const outcome = await store.change(async (items) => {
        const working = items.map((p) => ({ ...p }));
        const orderLines = [];

        for (const line of lines) {
          const id = parseId(line?.id);
          const qty = Number(line?.qty);
          if (!id || !Number.isInteger(qty) || qty <= 0) {
            return {
              state: items,
              value: { status: 400, payload: { error: "Invalid order line" } },
            };
          }

          const prod = working.find((p) => p.id === id);
          if (!prod) {
            return {
              state: items,
              value: { status: 404, payload: { error: `Product ${id} not found` } },
            };
          }
          if (prod.stock < qty) {
            return {
              state: items,
              value: {
                status: 409,
                payload: { error: `Only ${prod.stock} of ${prod.name} left` },
              },
            };
          }

          prod.stock -= qty;
          orderLines.push({ id: prod.id, name: prod.name, qty, price: prod.price });
        }

        const total = orderLines.reduce((sum, l) => sum + l.price * l.qty, 0);
        return {
          state: working,
          value: { status: 201, payload: { items: orderLines, total } },
        };
      });

      return res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      return next(err);
    }
  });

  // Static files sit after /api routes so API endpoints stay reachable.
  app.use(express.static("public"));

  app.use((req, res) => {
    return res.status(404).json({ error: "Not found" });
  });

  // Never leak stack traces, paths, or internal error messages to clients.
  app.use((err, req, res, next) => {
    void err;
    void next;
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}