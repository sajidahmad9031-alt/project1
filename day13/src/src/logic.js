import { HttpError } from "./errors.js";

export function placeOrder(products, items) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const updatedProducts = products.map((p) => ({ ...p }));
  const updatedById = new Map(updatedProducts.map((p) => [p.id, p]));

  let total = 0;

  for (const item of items) {
    const product = byId.get(item.id);
    if (!product) {
      throw new HttpError(404, `Product ${item.id} not found`);
    }
    if (product.stock < item.qty) {
      throw new HttpError(409, `Only ${product.stock} of ${product.name} left`);
    }

    const target = updatedById.get(item.id);
    target.stock -= item.qty;
    total += product.price * item.qty;
  }

  return {
    products: updatedProducts,
    order: {
      id: Date.now(),
      items,
      total,
    },
  };
}