export function alsoBought(orders, productId, limit = 3) {
  const total = new Map();
  const co = new Map();
  let mine = 0;

  for (const order of orders) {
    const unique = new Set(order);
    const hasTarget = unique.has(productId);
    if (hasTarget) mine += 1;

    for (const id of unique) {
      total.set(id, (total.get(id) ?? 0) + 1);
      if (hasTarget && id !== productId) {
        co.set(id, (co.get(id) ?? 0) + 1);
      }
    }
  }

  if (mine === 0) return [];

  return [...co.entries()]
    .map(([id, both]) => {
      const denom = Math.sqrt(mine * total.get(id));
      const score = denom === 0 ? 0 : Math.round((both / denom) * 100) / 100;
      return { id, both, score };
    })
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, limit);
}