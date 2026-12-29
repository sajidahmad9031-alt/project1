// public/cart.js
export function addToCart(cart, product) {
  const existing = cart.find((line) => line.id === product.id);
  const currentQty = existing?.qty ?? 0;

  if (currentQty >= product.stock) {
    return cart;
  }

  if (!existing) {
    return [
      ...cart,
      { id: product.id, name: product.name, price: product.price, qty: 1 },
    ];
  }

  return cart.map((line) =>
    line.id === product.id ? { ...line, qty: line.qty + 1 } : line
  );
}

export function removeOne(cart, productId) {
  return cart
    .map((line) =>
      line.id === productId ? { ...line, qty: line.qty - 1 } : line
    )
    .filter((line) => line.qty > 0);
}

export function totals(cart) {
  return cart.reduce(
    (acc, line) => ({
      items: acc.items + line.qty,
      price: acc.price + line.price * line.qty,
    }),
    { items: 0, price: 0 }
  );
}

export function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}