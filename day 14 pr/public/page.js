import { addToCart, debounce, removeOne, totals } from "./cart.js";

const STORAGE_KEY = "shop_cart_v1";
const $ = (id) => document.getElementById(id);

let cart = loadCart();
let latestProducts = [];
let submittingOrder = false;

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function make(tag, text, onClick) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (onClick) el.addEventListener("click", onClick);
  return el;
}

function isSafeImageSrc(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function api(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function showCart() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));

  const list = $("cart-items");
  list.replaceChildren(
    ...cart.map((line) => {
      const li = document.createElement("li");
      li.append(
        make("span", `${line.name} x${line.qty} (${line.price * line.qty})`),
        make("button", "-", () => {
          cart = removeOne(cart, line.id);
          showCart();
        })
      );
      return li;
    })
  );

  const t = totals(cart);
  $("cart-summary").textContent = `Items: ${t.items} | Total: ${t.price}`;
  $("order-btn").disabled = submittingOrder || cart.length === 0;
}

async function showProducts() {
  const q = $("q").value.trim();
  const sort = $("sort").value;
  const params = new URLSearchParams({ q, sort, limit: "12" });

  const data = await api(`/api/products?${params.toString()}`);
  latestProducts = Array.isArray(data.items) ? data.items : [];

  const container = $("products");
  container.replaceChildren(
    ...latestProducts.map((p) => {
      const card = document.createElement("article");

      if (isSafeImageSrc(p.image)) {
        const img = document.createElement("img");
        img.src = p.image.trim();
        img.alt = p.name;
        img.loading = "lazy";
        img.addEventListener("error", () => {
          img.remove();
        });
        card.append(img);
      }

      const outOfStock = p.stock <= 0;
      const btn = make("button", outOfStock ? "Sold out" : "Add to cart", () => {
        cart = addToCart(cart, p);
        showCart();
      });
      btn.disabled = outOfStock;

      card.append(
        make("h3", p.name),
        make("p", `Price: ${p.price} | Stock: ${p.stock}`),
        btn
      );
      return card;
    })
  );
}

async function placeOrder() {
  if (submittingOrder || cart.length === 0) return;

  submittingOrder = true;
  $("order-btn").disabled = true;
  $("order-status").textContent = "";
  $("order-status").className = "";

  try {
    const items = cart.map(({ id, qty }) => ({ id, qty }));
    await api("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    cart = [];
    $("order-status").textContent = "Order placed!";
  } catch (err) {
    $("order-status").textContent = err.message;
    $("order-status").className = "error";
  } finally {
    submittingOrder = false;
    await showProducts();
    showCart();
  }
}

$("q").addEventListener("input", debounce(showProducts, 300));
$("sort").addEventListener("change", showProducts);
$("order-btn").addEventListener("click", placeOrder);

showProducts();
showCart();