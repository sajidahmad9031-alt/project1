import express from "express";
import { load, change } from "./store.js";
import { search, checkProduct, placeOrder } from "./logic.js";

const app = express();
app.use(express.json());

app.get("/api/products", async (req, res) => {
  try {
    const products = await load();
    const result = search(products, req.query);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/api/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  const products = await load();
  const product = products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }
  res.json(product);
});

app.post("/api/products", async (req, res) => {
  const errors = checkProduct(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const created = await change((products) => {
    const nextId = products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    const product = {
      id: nextId,
      name: req.body.name.trim(),
      category: req.body.category,
      price: req.body.price,
      stock: req.body.stock,
    };
    return { products: [...products, product], result: product };
  });

  res.status(201).location(`/api/products/${created.id}`).json(created);
});

app.patch("/api/products/:id", async (req, res) => {
  const errors = checkProduct(req.body, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const id = Number(req.params.id);
  let found = false;

  const updated = await change((products) => {
    const nextProducts = products.map((p) => {
      if (p.id !== id) return p;
      found = true;
      return {
        ...p,
        ...req.body,
        ...(typeof req.body.name === "string" ? { name: req.body.name.trim() } : {}),
      };
    });
    return { products: nextProducts, result: nextProducts.find((p) => p.id === id) };
  });

  if (!found) {
    return res.status(404).json({ error: "Product not found" });
  }

  res.json(updated);
});

app.delete("/api/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  let deleted = false;

  await change((products) => {
    const nextProducts = products.filter((p) => {
      if (p.id === id) {
        deleted = true;
        return false;
      }
      return true;
    });
    return { products: nextProducts, result: deleted };
  });

  if (!deleted) {
    return res.status(404).json({ error: "Product not found" });
  }

  res.status(204).end();
});

app.post("/api/orders", async (req, res) => {
  try {
    const total = await change((products) => {
      const order = placeOrder(products, req.body?.items);
      return { products: order.products, result: order.total };
    });
    res.status(201).json({ message: "Thank you!", total });
  } catch (err) {
    const status = err.message.startsWith("Only ") ? 409 : 400;
    res.status(status).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`shop-api listening on http://localhost:${PORT}`);
});