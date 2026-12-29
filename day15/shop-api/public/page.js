let products = [];
const cart = new Map(); // productId -> qty

const productsEl = document.querySelector("#products");
const tipsEl = document.querySelector("#also-bought");
const cartItemsEl = document.querySelector("#cart-items");
const cartCountEl = document.querySelector("#cart-count");
const cartTotalEl = document.querySelector("#cart-total");
const checkoutBtn = document.querySelector("#checkout-btn");
const statusEl = document.querySelector("#status");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderProducts() {
  if (products.length === 0) {
    productsEl.innerHTML = "<p>No products available.</p>";
    return;
  }

  productsEl.innerHTML = products
    .map((p) => {
      const stock = p.stock ?? 0;
      const inCart = cart.get(Number(p.id)) ?? 0;
      const remaining = stock - inCart;
      return `
        <article class="card">
          <h3>${escapeHtml(p.name)}</h3>
          <div class="price">$${escapeHtml(p.price)}</div>
          <div class="stock ${remaining <= 3 ? "low" : ""}">
            ${remaining > 0 ? `${remaining} in stock` : "Out of stock"}
          </div>
          <button type="button" data-add="${escapeHtml(p.id)}" ${remaining <= 0 ? "disabled" : ""}>
            Add to cart
          </button>
        </article>
      `;
    })
    .join("");
}

function renderCart() {
  const entries = [...cart.entries()];
  const totalQty = entries.reduce((sum, [, qty]) => sum + qty, 0);
  cartCountEl.textContent = String(totalQty);
  checkoutBtn.disabled = entries.length === 0;

  if (entries.length === 0) {
    cartItemsEl.innerHTML = `<p style="color:#6b7280;margin:0">Your cart is empty.</p>`;
    cartTotalEl.textContent = "$0";
    return;
  }

  let totalPrice = 0;
  cartItemsEl.innerHTML = entries
    .map(([id, qty]) => {
      const p = products.find((item) => Number(item.id) === id);
      if (!p) return "";
      const line = p.price * qty;
      totalPrice += line;
      return `
        <div class="cart-row">
          <span>${escapeHtml(p.name)} × ${qty}</span>
          <span>
            $${line}
            <button type="button" class="ghost" data-remove="${id}">-</button>
          </span>
        </div>
      `;
    })
    .join("");

  cartTotalEl.textContent = `$${totalPrice}`;
}

export async function loadTips(productId) {
  tipsEl.innerHTML = `<p style="color:#6b7280;margin:0">Loading tips...</p>`;
  try {
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}/tips`);
    if (!res.ok) {
      tipsEl.innerHTML = "<p>Could not load recommendations.</p>";
      return;
    }

    const tips = await res.json();
    if (!Array.isArray(tips) || tips.length === 0) {
      tipsEl.innerHTML = "<p>No recommendations yet.</p>";
      return;
    }

    tipsEl.innerHTML = tips
      .map(
        (item) => `
          <div class="tip-card">
            <div>
              <strong>${escapeHtml(item.name ?? `Product #${item.id}`)}</strong>
              ${typeof item.price === "number" ? `<div style="font-size:0.85rem;color:#6b7280">$${item.price}</div>` : ""}
            </div>
            <button type="button" data-add="${escapeHtml(item.id)}">Add</button>
          </div>
        `
      )
      .join("");
  } catch {
    tipsEl.innerHTML = "<p>Network error while loading recommendations.</p>";
  }
}

async function fetchProducts() {
  const res = await fetch("/api/products");
  if (!res.ok) throw new Error("Failed to load products");
  products = await res.json();
  renderProducts();
  renderCart();
}

async function handleAdd(id) {
  const productId = Number(id);
  const p = products.find((item) => Number(item.id) === productId);
  if (!p) return;

  const current = cart.get(productId) ?? 0;
  if (typeof p.stock === "number" && current >= p.stock) return;

  cart.set(productId, current + 1);
  statusEl.textContent = "";
  renderProducts();
  renderCart();
  await loadTips(productId);
}

productsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add]");
  if (btn) handleAdd(btn.dataset.add);
});

tipsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add]");
  if (btn) handleAdd(btn.dataset.add);
});

cartItemsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove]");
  if (!btn) return;
  const id = Number(btn.dataset.remove);
  const qty = (cart.get(id) ?? 1) - 1;
  if (qty <= 0) cart.delete(id);
  else cart.set(id, qty);
  renderProducts();
  renderCart();
});

checkoutBtn.addEventListener("click", async () => {
  const items = [...cart.entries()].map(([productId, qty]) => ({ productId, qty }));
  checkoutBtn.disabled = true;
  statusEl.textContent = "Placing order...";

  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const data = await res.json();
    if (!res.ok) {
      statusEl.textContent = data?.error ?? "Order failed.";
      checkoutBtn.disabled = false;
      return;
    }

    cart.clear();
    statusEl.textContent = `Order ${data.id} placed!`;
    await fetchProducts();
  } catch {
    statusEl.textContent = "Network error while placing order.";
    checkoutBtn.disabled = false;
  }
});

fetchProducts().catch(() => {
  productsEl.innerHTML = "<p>Could not connect to API.</p>";
});