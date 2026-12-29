export function createLimiter({ max, windowMs, now = () => Date.now() }) {
  const visits = new Map();

  return function allow(who) {
    const current = now();
    const previous = visits.get(who) ?? [];
    const active = previous.filter((t) => current - t < windowMs);

    if (active.length >= max) {
      visits.set(who, active);
      const retryAfter = Math.max(1, Math.ceil((active[0] + windowMs - current) / 1000));
      return { ok: false, retryAfter };
    }

    active.push(current);
    visits.set(who, active);
    return { ok: true, left: max - active.length };
  };
}