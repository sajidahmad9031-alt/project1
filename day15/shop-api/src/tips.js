import { alsoBought } from "../../also.js";

export function getProductTips(products, orders, productId, limit = 3) {
  const orderItems = orders.map((order) =>
    Array.isArray(order)
      ? order
      : (order.items ?? []).map((item) => item.productId ?? item.id ?? item)
  );
  const recs = alsoBought(orderItems, Number(productId), limit);
  const byId = new Map(products.map((p) => [Number(p.id), p]));

  return recs.map((rec) => byId.get(Number(rec.id))).filter(Boolean);
}