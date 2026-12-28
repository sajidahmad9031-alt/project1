// logic.js
const SORT_FIELDS = new Set(["id", "name", "price", "stock"]);

const RULES = {
  name: (v) =>
    typeof v === "string" && v.trim().length >= 2
      ? null
      : "name needs at least 2 letters",
  category: (v) =>
    typeof v === "string" && /^[a-z]+$/.test(v)
      ? null
      : "category must be one word in small letters",
  price: (v) =>
    typeof v === "number" && Number.isFinite(v) && v > 0
      ? null
      : "price must be a number above 0",
  stock: (v) =>
    typeof v === "number" && Number.isInteger(v) && v >= 0
      ? null
      : "stock must be a whole number from 0",
};

export function search(products, query = {}) {
  const {
    category,
    q,
    min,
    max,
    sort = "id",
    page: rawPage = "1",
    limit: rawLimit = "10",
  } = query;

  const minPrice = min === undefined || min === "" ? 0 : Number(min);
  const maxPrice = max === undefined || max === "" ? Infinity : Number(max);
  if (Number.isNaN(minPrice) || Number.isNaN(maxPrice)) {
    throw new Error("min and max must be valid numbers");
  }

  const page = Number(rawPage);
  if (!Number.isInteger(page) || page < 1) {
    throw new Error("page must be a positive integer");
  }

  const limit = Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("limit must be a positive integer");
  }

  const dir = String(sort).startsWith("-") ? -1 : 1;
  const field = String(sort).replace(/^-/, "");
  if (!SORT_FIELDS.has(field)) {
    throw new Error("Sort by one of: id, name, price, stock");
  }

  const qLower = q ? String(q).toLowerCase() : "";

  const filtered = products
    .filter((p) => !category || p.category === category)
    .filter((p) => !qLower || p.name.toLowerCase().includes(qLower))
    .filter((p) => p.price >= minPrice && p.price <= maxPrice);

  const sorted = filtered.toSorted((a, b) => {
    const av = a[field];
    const bv = b[field];
    let cmp = 0;
    if (typeof av === "string" && typeof bv === "string") {
      cmp = av.localeCompare(bv);
    } else if (av < bv) {
      cmp = -1;
    } else if (av > bv) {
      cmp = 1;
    }
    if (cmp !== 0) return cmp * dir;
    return a.id - b.id;
  });

  const total = sorted.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const items = sorted.slice((page - 1) * limit, page * limit);

  return { total, page, pages, items };
}

export function checkProduct(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return ["body must be an object"];
  }

  const errors = [];

  for (const key of Object.keys(body)) {
    if (!Object.hasOwn(RULES, key)) {
      errors.push(`unknown field: ${key}`);
    }
  }

  if (partial && Object.keys(body).length === 0) {
    errors.push("nothing to update");
    return errors;
  }

  for (const [key, rule] of Object.entries(RULES)) {
    if (partial && !Object.hasOwn(body, key)) continue;
    const err = rule(body[key]);
    if (err) errors.push(err);
  }

  return errors;
}

export function placeOrder(products, lines) {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error("Order must contain at least one item");
  }

  // Phase 1: aggregate duplicate product IDs
  const wanted = new Map();
  for (const line of lines) {
    if (!line || typeof line !== "object") {
      throw new Error("Invalid order line");
    }
    const { id, qty } = line;
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error(`Invalid quantity for product ${id}`);
    }
    wanted.set(id, (wanted.get(id) ?? 0) + qty);
  }

  // Phase 2: validate availability & compute total without mutating
  const byId = new Map(products.map((p) => [p.id, p]));
  let total = 0;

  for (const [id, qty] of wanted.entries()) {
    const product = byId.get(id);
    if (!product) {
      throw new Error(`No product with id ${id}`);
    }
    if (product.stock < qty) {
      throw new Error(`Only ${product.stock} of ${product.name} left`);
    }
    total += product.price * qty;
  }

  // Phase 3: return a new product list with updated stock
  const nextProducts = products.map((p) =>
    wanted.has(p.id) ? { ...p, stock: p.stock - wanted.get(p.id) } : p
  );

  return { total, products: nextProducts };
}