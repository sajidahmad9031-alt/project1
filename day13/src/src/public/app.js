const state = {
    products: [],
    cart: new Map(), // id -> qty
};

const el = (id) => document.getElementById(id);

function showStatus(id, type, message) {
    const box = el(id);
    box.className = `status ${type}`;
    box.textContent = message;
}

function formatApiError(data, fallback) {
    if (!data) return fallback;
    if (Array.isArray(data.details) && data.details.length) {
        const lines = data.details.map((d) => `- ${d.field}: ${d.problem}`);
        return `${data.error}\n${lines.join("\n")}`;
    }
    return data.error || fallback;
}

async function loadProducts() {
    const params = new URLSearchParams({
        sort: el("sort").value,
        limit: "50",
    });
    const q = el("search").value.trim();
    if (q) params.set("q", q);

    const res = await fetch(`/api/products?${params}`);
    const data = await res.json();

    if (!res.ok) {
        showStatus("catalogStatus", "err", formatApiError(data, "Failed to load products"));
        return;
    }

    state.products = data;
    el("catalogStatus").className = "status";
    renderProducts();
    renderCart();
}

function renderProducts() {
    const list = el("productList");
    if (!state.products.length) {
        list.innerHTML = `<p class="muted">No products found.</p>`;
        return;
    }

    list.innerHTML = state.products
        .map(
            (p) => `
      <div class="card">
        <div class="row">
          <strong>${escapeHtml(p.name)}</strong>
          <span class="muted">#${p.id}</span>
        </div>
        <div class="muted">${escapeHtml(p.category)}</div>
        <div class="row">
          <strong>₹${p.price}</strong>
          <span class="muted">Stock: ${p.stock}</span>
        </div>
        <div class="row" style="margin-top: 6px;">
          <button type="button" data-add="${p.id}">Add to Cart</button>
          <button type="button" class="danger" data-del="${p.id}">Delete</button>
        </div>
      </div>`
        )
        .join("");
}

function renderCart() {
    const wrap = el("cartItems");
    let total = 0;
    const rows = [];

    for (const [id, qty] of state.cart.entries()) {
        const product = state.products.find((p) => p.id === id);
        if (!product) continue;
        total += product.price * qty;
        rows.push(`
      <div class="row" style="margin-bottom: 6px;">
        <span>${escapeHtml(product.name)} × ${qty}</span>
        <button type="button" class="secondary" data-remove="${id}">−</button>
      </div>
    `);
    }

    wrap.innerHTML = rows.length ? rows.join("") : "Cart is empty.";
    el("cartTotal").textContent = `₹${total}`;
    el("orderBtn").disabled = rows.length === 0;
}

function escapeHtml(str) {
    return String(str)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

el("productList").addEventListener("click", async (e) => {
    const addId = e.target.dataset.add;
    const delId = e.target.dataset.del;

    if (addId) {
        const id = Number(addId);
        state.cart.set(id, (state.cart.get(id) ?? 0) + 1);
        renderCart();
    }

    if (delId) {
        const key = el("apiKey").value.trim();
        const res = await fetch(`/api/products/${delId}`, {
            method: "DELETE",
            headers: key ? { "X-Api-Key": key } : {},
        });

        if (res.status === 204) {
            state.cart.delete(Number(delId));
            showStatus("adminStatus", "ok", `Deleted product #${delId}`);
            await loadProducts();
        } else {
            const data = await res.json().catch(() => null);
            showStatus("adminStatus", "err", formatApiError(data, "Delete failed"));
        }
    }
});

el("cartItems").addEventListener("click", (e) => {
    const id = e.target.dataset.remove;
    if (!id) return;
    const numId = Number(id);
    const nextQty = (state.cart.get(numId) ?? 0) - 1;
    if (nextQty <= 0) state.cart.delete(numId);
    else state.cart.set(numId, nextQty);
    renderCart();
});

el("orderBtn").addEventListener("click", async () => {
    const items = [...state.cart.entries()].map(([id, qty]) => ({ id, qty }));
    const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
        showStatus("orderStatus", "err", formatApiError(data, "Order failed"));
        return;
    }

    state.cart.clear();
    showStatus("orderStatus", "ok", `Order placed! Total: ₹${data.total}`);
    await loadProducts();
});

el("addForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const key = el("apiKey").value.trim();
    const body = {
        name: el("newName").value,
        category: el("newCategory").value,
        price: Number(el("newPrice").value),
    };
    const stockRaw = el("newStock").value.trim();
    if (stockRaw !== "") body.stock = Number(stockRaw);

    const res = await fetch("/api/products", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(key ? { "X-Api-Key": key } : {}),
        },
        body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
        showStatus("adminStatus", "err", formatApiError(data, "Create failed"));
        return;
    }

    el("addForm").reset();
    showStatus("adminStatus", "ok", `Created product #${data.id}: ${data.name}`);
    await loadProducts();
});

el("search").addEventListener("input", loadProducts);
el("sort").addEventListener("change", loadProducts);
el("refreshBtn").addEventListener("click", loadProducts);

loadProducts();